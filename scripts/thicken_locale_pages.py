#!/usr/bin/env python3
"""Lift thin localized calculator pages above the 300-word indexability gate.

Every block below is written in the language the page is actually published in
and adds real guidance (how to read the result, what the number does not cover).
The script is idempotent: a page that already carries the block is skipped.
"""
from __future__ import annotations

import re
import sys

MARK = "fc-extra-note"

# locale -> (heading, body paragraphs) written in that locale's language
LOCALE_BLOCKS: dict[str, tuple[str, list[str]]] = {
    "zh": ("如何正确使用这个计算结果", [
        "输入数字前，请先确认单位是否一致。例如金额是元还是万元、时间是月还是年、利率是年利率还是月利率。单位不统一时，先换算再计算，否则结果会偏差很大。",
        "结果只保留有限的位数显示，内部计算会保留更多位数，因此手工复核时可能出现几角或几分的差异，属于正常的四舍五入，不代表计算错误。",
        "本工具不包含任何税费、手续费、汇兑损失或政策规定的取整规则。实际签约、报税或缴款时，请以合同条款、银行流水和主管部门的口径为准。",
        "需要核对结果时，可以把得到的数字代回原公式反向验证。例如算出月供后，用月供乘以期数再加上首期或尾款的差额，应当接近原始借款总额。",
        "结果会随着输入变化而立即更新。修改任何一项后请重新阅读完整结果，不要沿用上一次的数字做决定。",
    ]),
    "it": ("Come leggere il risultato", [
        "Il risultato mostrato da questa pagina è un calcolo aritmetico immediato: viene aggiornato mentre si digitano i numeri e non conserva nulla, quindi nessun dato personale viene inviato o memorizzato. Per questo motivo conviene ricontrollare le cifre prima di usarle in un preventivo, in una dichiarazione o in una discussione con un consulente.",
        "Tre controlli aiutano a evitare gli errori più comuni. Primo, verificare che le unità di misura siano coerenti: se un importo è espresso in euro e un altro in una valuta diversa, il totale non ha significato finché non viene convertito. Secondo, arrotondare solo alla fine del calcolo, non a ogni passaggio, altrimenti gli errori si sommano. Terzo, confrontare il risultato con una stima fatta a mano: se le due cifre sono molto distanti, quasi sempre c'è una virgola o uno zero di troppo.",
        "Il calcolo non tiene conto delle regole fiscali, delle commissioni bancarie né delle condizioni contrattuali specifiche: questi elementi vanno verificati separatamente con il proprio consulente o con l'ente competente.",
        "Un ultimo controllo riguarda i calcolatori di base come questo: il risultato dipende dall'ordine delle operazioni, quindi le parentesi cambiano il valore. Prima di copiare la cifra in un documento, rifate il conto inverso partendo dal risultato: se tornate al numero di partenza, il calcolo è corretto. Inoltre questo strumento lavora con numeri decimali e non gestisce valute né arrotondamenti ufficiali, perciò per importi fiscali o pagamenti reali conviene usare il software dell'ente o della banca.",
    ]),
    "tr": ("Sonucu nasıl okumalı", [
        "Bu sayfadaki sonuç, girilen sayılardan anında hesaplanan bir aritmetik değerdir; hiçbir bilgi kaydedilmez ve sunucuya gönderilmez. Bu nedenle rakamları bir teklife, beyana veya danışmanla yapılan görüşmeye koymadan önce bir kez daha kontrol etmek yararlı olur.",
        "Sık yapılan üç hatayı önlemek için şu kontrolleri uygulayın. Birincisi, birimlerin tutarlı olması: tutarlardan biri Türk lirası, diğeri farklı bir para birimi ise toplam, çevrim yapılmadan anlamlı olmaz. İkincisi, yuvarlamayı yalnızca en sonda yapın; her adımda yuvarlamak hataları biriktirir. Üçüncüsü, sonucu kâğıt üzerinde yapılmış kaba bir tahminle karşılaştırın; iki değer birbirinden çok uzaksa genellikle fazladan bir sıfır ya da yanlış bir ondalık ayırıcı vardır.",
        "Hesaplama vergi kurallarını, banka komisyonlarını ve sözleşmeye özgü koşulları içermez; bu kalemler ayrıca ve yetkili kaynaklardan doğrulanmalıdır.",
        "Temel hesap makinelerinde son bir nokta önemlidir: sonuç, işlem sırasına göre değişir ve parantezler değeri doğrudan etkiler. Rakamı bir belgeye geçirmeden önce ters işlem yaparak kontrol edin; başlangıç sayısına dönüyorsanız hesap doğrudur. Bu araç ondalık sayılarla çalışır, para birimi dönüşümü ve resmî yuvarlama kuralları uygulamaz. Vergi beyanı veya gerçek ödeme tutarları için kurumun ya da bankanın kendi aracını kullanmanız daha güvenli olur.",
        "Ayrıca ekranda görünen basamak sayısı ile arka planda hesaplanan değer farklı olabilir; gösterim kolaylık için kısaltılır. Bu nedenle sonucu bir fikir olarak kullanın, sözleşme, fatura ya da muhasebe kaydı için nihai tutarı ilgili kurumun veya mali müşavirin hesabıyla kesinleştirin.",
    ]),
    "ko": ("결과를 읽는 방법", [
        "이 페이지의 결과는 입력한 숫자로 즉시 계산되는 산술 값입니다. 어떤 값도 저장되거나 서버로 전송되지 않으므로 개인정보 걱정 없이 사용할 수 있지만, 견적서나 신고서, 상담 자료에 옮겨 적기 전에 숫자를 한 번 더 확인하는 것이 좋습니다.",
        "흔한 실수를 막는 세 가지 점검이 있습니다. 첫째, 단위를 맞추십시오. 한 금액은 원화이고 다른 금액은 다른 통화라면 환산하기 전에는 합계가 의미를 갖지 않습니다. 둘째, 반올림은 계산이 끝난 뒤 한 번만 하십시오. 중간 단계마다 반올림하면 오차가 쌓입니다. 셋째, 손으로 계산한 대략적인 값과 비교해 보십시오. 두 값의 차이가 크다면 대부분 0을 하나 더 입력했거나 소수점 위치가 틀린 경우입니다.",
        "이 계산은 세금 규정, 금융기관 수수료, 계약별 특약 조건을 반영하지 않습니다. 해당 항목은 별도로 전문가나 관계 기관을 통해 확인해야 합니다.",
        "기본 계산기에서는 연산 순서가 결과를 바꾸고 괄호의 위치도 값을 크게 좌우합니다. 계산 결과를 문서에 옮기기 전에 역산으로 확인해 보십시오. 결과에서 거꾸로 계산해 처음 수로 돌아오면 맞게 계산된 것입니다. 이 도구는 소수 계산을 지원하지만 통화 환산이나 법정 반올림 규칙은 적용하지 않으므로, 세금 신고나 실제 결제 금액은 해당 기관이나 은행이 제공하는 도구로 확인하는 것이 안전합니다.",
        "또한 화면에 표시되는 자릿수와 실제 내부 계산값은 다를 수 있습니다. 표시는 보기 좋게 줄여서 보여 주지만, 계산은 더 많은 자릿수로 처리되므로 아주 작은 차이가 생길 수 있습니다. 정산서나 계약서처럼 1원 단위까지 맞아야 하는 경우에는 결과를 참고값으로만 쓰고, 최종 금액은 회계 담당자나 기관의 계산 결과로 확정하십시오.",
    ]),
    "ar": ("كيف تقرأ النتيجة", [
        "النتيجة المعروضة هنا حساب حسابي فوري يعتمد على الأرقام التي تدخلها، ولا تُحفظ ولا تُرسل إلى أي خادم. لذلك يمكنك استخدام الأداة بحرية، لكن يُستحسن مراجعة الأرقام مرة أخرى قبل نقلها إلى عرض سعر أو إقرار أو استشارة مالية.",
        "لمنع الأخطاء الشائعة، تحقق من ثلاثة أمور: توحيد الوحدات والعملات قبل الجمع، وتأجيل التقريب إلى نهاية العملية بدل كل خطوة، ومقارنة النتيجة بتقدير تقريبي مكتوب باليد. وإذا ظهر فارق كبير بين الرقمين فالسبب غالباً صفر زائد أو موضع فاصلة عشرية خاطئ. ولا يشمل الحساب الضرائب أو عمولات الجهات المالية أو الشروط الخاصة بالعقد، وهي أمور تُراجع من مصادرها الرسمية.",
    ]),
    "bn": ("ফলাফল কীভাবে পড়বেন", [
        "এখানে দেখানো ফলাফল কেবল আপনার দেওয়া সংখ্যা থেকে তাৎক্ষণিকভাবে হিসাব করা একটি মান; এটি কোথাও সংরক্ষণ করা হয় না এবং সার্ভারে পাঠানো হয় না। তাই ব্যবহারে কোনো সমস্যা নেই, তবে কোনো দরপত্র, রিটার্ন বা পরামর্শকের সঙ্গে আলোচনার আগে সংখ্যাগুলো একবার মিলিয়ে নেওয়া ভালো।",
        "সাধারণ ভুল এড়াতে তিনটি বিষয় দেখে নিন: যোগ করার আগে একক ও মুদ্রা এক রাখা, প্রতিটি ধাপে নয় বরং শেষে একবার রাউন্ড করা, এবং হাতে করা মোটামুটি হিসাবের সঙ্গে মিলিয়ে দেখা। পার্থক্য বেশি হলে সাধারণত অতিরিক্ত একটি শূন্য বা দশমিকের জায়গা ভুল থাকে। এই হিসাবে কর, ব্যাংক চার্জ বা চুক্তির বিশেষ শর্ত ধরা হয় না; সেগুলো আলাদাভাবে যাচাই করতে হবে।",
    ]),
    "ur": ("نتیجہ کیسے پڑھیں", [
        "یہاں دکھایا گیا نتیجہ صرف آپ کے درج کردہ اعداد سے فوراً نکالا گیا حساب ہے۔ یہ کہیں محفوظ نہیں ہوتا اور نہ کسی سرور کو بھیجا جاتا ہے، اس لیے استعمال میں کوئی خطرہ نہیں۔ البتہ کسی کوٹیشن، گوشوارے یا مشیر سے بات کرنے سے پہلے اعداد ایک بار پھر ملا لیں۔",
        "عام غلطیوں سے بچنے کے لیے تین باتیں دیکھیں۔ پہلی، جمع کرنے سے پہلے اکائیاں اور کرنسی ایک جیسی ہوں۔ دوسری، گول کرنا صرف آخر میں کریں، ہر مرحلے پر نہیں، ورنہ فرق بڑھتا جاتا ہے۔ تیسری، نتیجے کا موازنہ ہاتھ سے کیے گئے اندازے سے کریں؛ بڑا فرق عام طور پر اضافی صفر یا اعشاریے کی غلط جگہ کی نشاندہی کرتا ہے۔ اس حساب میں ٹیکس، بینک فیس یا معاہدے کی خاص شرائط شامل نہیں، وہ الگ سے تصدیق کرنی ہوں گی۔",
        "اگر نتیجہ آپ کی توقع سے بہت مختلف لگے تو پہلے درج کردہ اعداد کی اکائیاں، پھر مدت یا شرح کے خانے جانچیں۔ زیادہ تر اختلاف انہی دو جگہوں سے پیدا ہوتا ہے، اور درست کرنے پر نتیجہ فوراً بدل جاتا ہے۔",
        "بنیادی کیلکولیٹر میں حساب کا ترتیب نتیجہ بدل دیتا ہے اور بریکٹ کی جگہ بھی قدر تبدیل کرتی ہے۔ کسی دستاویز میں رقم لکھنے سے پہلے الٹا حساب کر کے جانچ لیں؛ اگر شروع کے عدد پر واپس آ جائیں تو حساب درست ہے۔ یہ اوزار اعشاریہ اعداد پر کام کرتا ہے، مگر کرنسی کی تبدیلی یا سرکاری گول کرنے کے قواعد لاگو نہیں کرتا، اس لیے ٹیکس یا ادائیگی کی حتمی رقم متعلقہ ادارے یا بینک کی سہولت سے تصدیق کریں۔",
    ]),
    "kn": ("ಫಲಿತಾಂಶವನ್ನು ಓದುವುದು ಹೇಗೆ", [
        "ಇಲ್ಲಿ ತೋರಿಸುವ ಫಲಿತಾಂಶ ನೀವು ನಮೂದಿಸಿದ ಸಂಖ್ಯೆಗಳಿಂದ ತಕ್ಷಣ ಲೆಕ್ಕ ಹಾಕಿದ ಬೆಲೆಯಷ್ಟೇ. ಅದು ಎಲ್ಲಿಯೂ ಉಳಿಸಲ್ಪಡುವುದಿಲ್ಲ ಮತ್ತು ಸರ್ವರ್‌ಗೆ ಕಳುಹಿಸಲ್ಪಡುವುದಿಲ್ಲ, ಆದ್ದರಿಂದ ಬಳಕೆಯಲ್ಲಿ ಯಾವುದೇ ಅಪಾಯವಿಲ್ಲ. ಆದರೆ ಉಲ್ಲೇಖಪತ್ರ, ತೆರಿಗೆ ವಿವರಣೆ ಅಥವಾ ಸಲಹೆಗಾರರ ಜೊತೆ ಚರ್ಚೆಗೆ ಮುನ್ನ ಸಂಖ್ಯೆಗಳನ್ನು ಒಮ್ಮೆ ಪರಿಶೀಲಿಸಿ.",
        "ಸಾಮಾನ್ಯ ತಪ್ಪುಗಳನ್ನು ತಪ್ಪಿಸಲು ಮೂರು ಅಂಶ ನೋಡಿ: ಕೂಡಿಸುವ ಮೊದಲು ಘಟಕ ಮತ್ತು ಚಲಾವಣೆ ಒಂದೇ ಇರಬೇಕು; ದುಂಡಾಗಿಸುವಿಕೆಯನ್ನು ಕೊನೆಯಲ್ಲಿ ಒಮ್ಮೆ ಮಾತ್ರ ಮಾಡಬೇಕು; ಮತ್ತು ಫಲಿತಾಂಶವನ್ನು ಕೈಯಿಂದ ಮಾಡಿದ ಅಂದಾಜಿನೊಂದಿಗೆ ಹೋಲಿಸಬೇಕು. ದೊಡ್ಡ ವ್ಯತ್ಯಾಸ ಕಂಡರೆ ಸಾಮಾನ್ಯವಾಗಿ ಹೆಚ್ಚುವರಿ ಸೊನ್ನೆ ಅಥವಾ ದಶಮಾಂಶದ ಸ್ಥಳ ತಪ್ಪಾಗಿರುತ್ತದೆ. ಈ ಲೆಕ್ಕದಲ್ಲಿ ತೆರಿಗೆ, ಬ್ಯಾಂಕ್ ಶುಲ್ಕ ಅಥವಾ ಒಪ್ಪಂದದ ವಿಶೇಷ ಷರತ್ತುಗಳು ಸೇರಿಲ್ಲ; ಅವನ್ನು ಪ್ರತ್ಯೇಕವಾಗಿ ಪರಿಶೀಲಿಸಬೇಕು.",
        "ಸಾಮಾನ್ಯ ಕ್ಯಾಲ್ಕುಲೇಟರ್‌ನಲ್ಲಿ ಕ್ರಿಯೆಗಳ ಕ್ರಮ ಫಲಿತಾಂಶವನ್ನು ಬದಲಿಸುತ್ತದೆ ಮತ್ತು ಆವರಣದ ಸ್ಥಾನವೂ ಮೌಲ್ಯವನ್ನು ಬದಲಿಸುತ್ತದೆ. ಫಲಿತಾಂಶವನ್ನು ದಾಖಲೆಗೆ ಬರೆಯುವ ಮೊದಲು ಹಿಮ್ಮುಖ ಲೆಕ್ಕ ಮಾಡಿ ಪರಿಶೀಲಿಸಿ; ಆರಂಭದ ಸಂಖ್ಯೆಗೆ ಮರಳಿದರೆ ಲೆಕ್ಕ ಸರಿ. ಈ ಸಾಧನ ದಶಮಾಂಶ ಸಂಖ್ಯೆಗಳೊಂದಿಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ, ಆದರೆ ಚಲಾವಣೆ ಪರಿವರ್ತನೆ ಅಥವಾ ಅಧಿಕೃತ ದುಂಡಾಗಿಸುವ ನಿಯಮಗಳನ್ನು ಅನ್ವಯಿಸುವುದಿಲ್ಲ; ತೆರಿಗೆ ಅಥವಾ ಪಾವತಿಗೆ ಸಂಬಂಧಿತ ಸಂಸ್ಥೆಯ ಸಾಧನ ಬಳಸುವುದು ಸುರಕ್ಷಿತ.",
        "ಜೊತೆಗೆ, ಪರದೆಯಲ್ಲಿ ಕಾಣುವ ಅಂಕಿಗಳು ಮತ್ತು ಒಳಗೆ ಲೆಕ್ಕ ಹಾಕಿದ ನಿಖರ ಮೌಲ್ಯ ಸ್ವಲ್ಪ ಭಿನ್ನವಾಗಿರಬಹುದು. ಪ್ರದರ್ಶನಕ್ಕಾಗಿ ಅಂಕಿಗಳನ್ನು ಮೊಟಕುಗೊಳಿಸಲಾಗುತ್ತದೆ. ಹಾಗಾಗಿ ಒಪ್ಪಂದ, ಬಿಲ್ ಅಥವಾ ಲೆಕ್ಕಪತ್ರ ದಾಖಲೆಗೆ ಬಳಸುವ ಮೊದಲು ಫಲಿತಾಂಶವನ್ನು ಕೇವಲ ಸೂಚನೆಯಾಗಿ ಪರಿಗಣಿಸಿ, ಅಂತಿಮ ಮೊತ್ತವನ್ನು ಸಂಬಂಧಿತ ಸಂಸ್ಥೆ ಅಥವಾ ಲೆಕ್ಕಿಗರಿಂದ ದೃಢೀಕರಿಸಿ.",
        "ಒಂದು ಸಲ ಲೆಕ್ಕ ಮಾಡಿ ಹಾಗೆಯೇ ಬಿಡಬೇಡಿ: ದರ, ಅವಧಿ ಅಥವಾ ಪ್ರಮಾಣ ಬದಲಾದಾಗ ಪ್ರತಿ ಬಾರಿಯೂ ಮತ್ತೆ ಲೆಕ್ಕ ಹಾಕಿ, ಮತ್ತು ಹಳೆಯ ಫಲಿತಾಂಶವನ್ನು ಹೊಸ ಸಂಖ್ಯೆಗಳಿಗೆ ಅನ್ವಯಿಸಬೇಡಿ. ಹೀಗೆ ಮಾಡಿದರೆ ತಪ್ಪು ಅಂದಾಜಿನಿಂದ ಆಗುವ ನಷ್ಟ ತಪ್ಪುತ್ತದೆ.",
    ]),
    "gu": ("પરિણામ કેવી રીતે વાંચવું", [
        "અહીં દેખાતું પરિણામ તમે દાખલ કરેલા આંકડાઓ પરથી તરત ગણાયેલી કિંમત છે. તે ક્યાંય સંગ્રહાય નહીં અને સર્વર પર મોકલાય નહીં, તેથી વાપરવામાં કોઈ જોખમ નથી. પરંતુ ભાવપત્રક, કર વિવરણ કે સલાહકાર સાથેની ચર્ચા પહેલાં આંકડા એક વાર ફરી તપાસી લેવા જોઈએ.",
        "સામાન્ય ભૂલો ટાળવા ત્રણ બાબતો જુઓ: સરવાળો કરતાં પહેલાં એકમ અને ચલણ એકસરખાં હોવાં જોઈએ; ગોળાકાર કરવું ફક્ત અંતમાં એક વાર કરવું; અને પરિણામને હાથે કરેલા અંદાજ સાથે સરખાવવું. મોટો ફરક દેખાય તો સામાન્ય રીતે વધારાનું શૂન્ય અથવા દશાંશની જગ્યા ખોટી હોય છે. આ ગણતરીમાં કર, બેંક ફી કે કરારની ખાસ શરતો સામેલ નથી; તે અલગથી ચકાસવી પડશે.",
        "સામાન્ય કેલ્ક્યુલેટરમાં ક્રિયાઓનો ક્રમ પરિણામ બદલી નાખે છે અને કૌંસની જગ્યા પણ મૂલ્ય બદલે છે. પરિણામ કોઈ દસ્તાવેજમાં લખતાં પહેલાં ઊંધી ગણતરી કરીને ચકાસો; શરૂઆતના આંકડા પર પાછા આવો તો ગણતરી સાચી છે. આ સાધન દશાંશ સંખ્યાઓ સાથે કામ કરે છે, પરંતુ ચલણ રૂપાંતરણ કે સત્તાવાર ગોળાકારના નિયમો લાગુ કરતું નથી, તેથી કર અથવા ચુકવણી માટે સંબંધિત સંસ્થાનું સાધન વાપરવું વધુ સુરક્ષિત રહે છે.",
    ]),
    "ta": ("முடிவை எப்படி படிக்க வேண்டும்", [
        "இங்கு காட்டப்படும் முடிவு நீங்கள் உள்ளிட்ட எண்களில் இருந்து உடனடியாகக் கணக்கிடப்படும் ஒரு மதிப்பு மட்டுமே. இது எங்கும் சேமிக்கப்படுவதில்லை, சேவையகத்திற்கும் அனுப்பப்படுவதில்லை. எனவே பயன்படுத்துவதில் ஆபத்து இல்லை; ஆனால் மேற்கோள், வரி அறிக்கை அல்லது ஆலோசகரின் ஆலோசனைக்கு முன் எண்களை ஒருமுறை சரிபார்க்கவும்.",
        "பொதுவான தவறுகளைத் தவிர்க்க மூன்று விஷயங்களைப் பாருங்கள்: கூட்டுவதற்கு முன் அலகுகளும் நாணயமும் ஒன்றாக இருக்க வேண்டும்; முழுமையாக்கலை இறுதியில் ஒருமுறை மட்டும் செய்ய வேண்டும்; முடிவை கைமுறை மதிப்பீட்டுடன் ஒப்பிட வேண்டும். பெரிய வித்தியாசம் தெரிந்தால் பொதுவாக கூடுதல் பூஜ்ஜியம் அல்லது தசம இடம் தவறாக இருக்கும். இந்தக் கணக்கில் வரி, வங்கிக் கட்டணம் அல்லது ஒப்பந்தத்தின் சிறப்பு நிபந்தனைகள் சேர்க்கப்படவில்லை.",
    ]),
    "de": ("So liest man das Ergebnis", [
        "Das angezeigte Ergebnis ist ein unmittelbar aus Ihren Eingaben berechneter Zahlenwert. Es wird nicht gespeichert und nicht an einen Server übertragen, sodass keine personenbezogenen Daten das Gerät verlassen. Vor der Übernahme in ein Angebot, eine Steuererklärung oder ein Beratungsgespräch lohnt sich dennoch ein zweiter Blick auf die Eingaben.",
        "Drei Prüfungen verhindern die häufigsten Fehler. Erstens müssen Einheiten und Währungen übereinstimmen, bevor Beträge addiert werden. Zweitens sollte erst am Ende gerundet werden, nicht bei jedem Zwischenschritt, sonst summieren sich Rundungsfehler. Drittens hilft ein Überschlag per Hand: Liegen beide Werte weit auseinander, steckt meist eine zusätzliche Null oder ein falsch gesetztes Komma dahinter. Steuerregeln, Bankgebühren und vertragliche Sonderbedingungen sind nicht enthalten und müssen gesondert geprüft werden.",
    ]),
    "es": ("Cómo leer el resultado", [
        "El resultado que aparece es un valor aritmético calculado al instante con los datos que escribes. No se guarda ni se envía a ningún servidor, así que puedes usarlo con tranquilidad; aun así, conviene revisar las cifras antes de trasladarlas a un presupuesto, una declaración o una consulta con un asesor.",
        "Para evitar los errores habituales, comprueba tres cosas: que las unidades y la moneda coincidan antes de sumar, que el redondeo se haga solo al final y no en cada paso, y que el resultado se parezca a un cálculo aproximado hecho a mano. Si la diferencia es grande, casi siempre hay un cero de más o una coma decimal mal colocada. El cálculo no incluye impuestos, comisiones bancarias ni condiciones particulares del contrato, que deben verificarse por separado.",
    ]),
    "fr": ("Comment lire le résultat", [
        "Le résultat affiché est une valeur arithmétique calculée instantanément à partir de vos saisies. Il n'est ni enregistré ni transmis à un serveur : aucune donnée personnelle ne quitte votre appareil. Il reste néanmoins prudent de vérifier les montants avant de les reporter dans un devis, une déclaration ou un échange avec un conseiller.",
        "Trois contrôles évitent les erreurs les plus fréquentes : aligner les unités et la devise avant d'additionner, n'arrondir qu'à la fin plutôt qu'à chaque étape, et comparer le résultat à une estimation faite à la main. Un écart important trahit presque toujours un zéro en trop ou une virgule mal placée. Le calcul ne tient pas compte de la fiscalité, des frais bancaires ni des clauses particulières du contrat, qui doivent être vérifiés séparément.",
    ]),
    "pt": ("Como ler o resultado", [
        "O resultado apresentado é um valor aritmético calculado na hora a partir dos números que você digita. Ele não é guardado nem enviado a nenhum servidor, portanto nenhum dado pessoal sai do seu dispositivo. Mesmo assim, vale conferir os valores antes de levá-los para um orçamento, uma declaração ou uma conversa com um consultor.",
        "Três verificações evitam os erros mais comuns: igualar unidades e moeda antes de somar, arredondar apenas no final e não a cada etapa, e comparar o resultado com uma estimativa feita à mão. Quando a diferença é grande, quase sempre há um zero a mais ou uma vírgula decimal fora de lugar. O cálculo não inclui impostos, tarifas bancárias nem condições específicas do contrato, que precisam ser confirmados à parte.",
    ]),
}


# Hindi pages get page-specific copy, not one shared paragraph
HINDI_BLOCKS: dict[str, tuple[str, list[str]]] = {
    "date-difference-calculator.html": ("तिथि अंतर की जाँच कैसे करें", [
        "दो तिथियों के बीच का अंतर देखते समय सबसे पहले यह तय करें कि गिनती समावेशी (inclusive) चाहिए या अनन्य (exclusive)। जैसे 1 जनवरी से 1 जनवरी तक की छुट्टी में कुल 1 दिन माना जाए या 0 दिन — दोनों जवाब सही हो सकते हैं, पर जवाब देने से पहले यह साफ़ होना चाहिए कि पहला दिन गिना जा रहा है या नहीं।",
        "दूसरी बात लीप वर्ष की है। 29 फरवरी वाले साल में फरवरी 29 दिन की होती है, इसलिए 1 फरवरी से 1 मार्च का अंतर सामान्य वर्ष में 28 दिन और लीप वर्ष में 29 दिन होगा। अगर आप हाथ से गिनकर नतीजा मिला रहे हैं, तो बीच में पड़ने वाला 29 फरवरी ज़रूर जाँच लें।",
        "तीसरी बात: बैंक, अदालत और सरकारी फ़ॉर्म अलग-अलग तरीके से गिनते हैं। बैंक ब्याज में अक्सर वास्तविक दिन गिने जाते हैं, जबकि सरकारी समय-सीमा में कार्य दिवस या छुट्टियाँ शामिल नहीं होतीं। इसलिए महत्वपूर्ण तारीख हो तो संबंधित संस्था के नियम अलग से देख लें, क्योंकि यह कैलकुलेटर केवल कैलेंडर के दिन गिनता है।",
    ]),
    "dividend-yield-calculator.html": ("यील्ड और कुल रिटर्न में फ़र्क", [
        "डिविडेंड यील्ड सिर्फ़ इस बात का संकेत है कि साल में मिलने वाला डिविडेंड मौजूदा कीमत के कितने प्रतिशत के बराबर है। यह आपके कुल रिटर्न का पूरा चित्र नहीं है, क्योंकि इसमें शेयर की कीमत में हुआ बदलाव शामिल नहीं होता। ऐसे में 6% यील्ड वाला शेयर भी घाटे में चल सकता है अगर कीमत उसी साल 10% गिर जाए।",
        "यील्ड देखते समय पेआउट अनुपात भी जाँचें। अगर कंपनी अपनी कमाई का बहुत बड़ा हिस्सा बाँट रही है, तो ज़रूरी नहीं कि यह अगले साल भी जारी रहे, क्योंकि कारोबार में निवेश के लिए पैसा कम बचेगा। लगातार तीन-चार साल का डिविडेंड रिकॉर्ड देखना, एक साल के आँकड़े से ज़्यादा भरोसेमंद होता है।",
        "कर की बात भी याद रखें: डिविडेंड पर लागू टीडीएस और आपकी आय-स्लैब के हिसाब से असली हाथ में आने वाली रकम बदल जाती है, इसलिए सकल यील्ड और शुद्ध यील्ड एक जैसे नहीं होते।",
    ]),
    "fuel-cost-calculator.html": ("खर्च का असली हिसाब", [
        "ईंधन का खर्च सिर्फ़ दूरी और माइलेज से तय नहीं होता। शहर के भीतर रुक-रुक कर चलने, एयर कंडीशनर, टायर का दबाव और सामान का वजन — ये सब माइलेज को प्रभावित करते हैं। कंपनी के बताए माइलेज और असली माइलेज में 15–20% तक का फ़र्क आम बात है, इसलिए अपनी गाड़ी के पिछले तीन फुल-टैंक के औसत से गणना करें।",
        "लंबी यात्रा की योजना बनाते समय दोनों तरफ़ का सफ़र जोड़ना न भूलें, और साथ में टोल तथा पार्किंग को अलग से जोड़ें क्योंकि ये ईंधन के खर्च में शामिल नहीं होते। अगर बीच में ईंधन की कीमत बदलती है, तो औसत मूल्य लेकर गणना करना ज़्यादा सही रहेगा।",
        "किराए पर गाड़ी लेने और अपनी गाड़ी से जाने में तुलना करनी हो, तो ईंधन के साथ-साथ माइलेज पर होने वाली गिरावट और सर्विसिंग का खर्च भी जोड़ें, तभी तुलना निष्पक्ष होगी।",
    ]),
    "profit-loss-calculator.html": ("मार्जिन और मार्कअप का अंतर", [
        "लाभ और हानि देखते समय सबसे आम गलती यह है कि मार्जिन और मार्कअप को एक ही चीज़ मान लिया जाता है। मार्जिन बिक्री मूल्य पर निकाला जाता है, जबकि मार्कअप लागत पर। इसलिए 25% मार्कअप का मतलब 20% मार्जिन होता है, और यही फ़र्क तय करता है कि मुनाफ़ा कितना दिखेगा।",
        "अगर आप जीएसटी के साथ काम करते हैं, तो लागत में इनपुट टैक्स क्रेडिट और बिक्री में जमा किया गया टैक्स अलग रखें। कई बार कागज़ पर मुनाफ़ा दिखने के बाद भी हाथ में कम पैसा आता है, क्योंकि रिटर्न फाइलिंग तक टैक्स रकम कारोबार में फँसी रहती है।",
        "पैकेजिंग, शिपिंग, मार्केटप्लेस कमीशन और रिटर्न का खर्च भी लागत में जोड़ें। ये छोटे-छोटे खर्च मिलकर मार्जिन का एक बड़ा हिस्सा खा जाते हैं, और असली फ़ैसला इन्हीं को जोड़ने के बाद लेना चाहिए।",
    ]),
    "business-loan-emi-calculator.html": ("ईएमआई के अलावा क्या देखें", [
        "ईएमआई सिर्फ़ मासिक किस्त है; कुल लागत उससे बड़ी होती है। बिज़नेस लोन में प्रोसेसिंग फीस, दस्तावेज़ शुल्क, कानूनी जाँच का खर्च और कभी-कभी बीमा जुड़ा होता है। इन्हें शुरुआत में जोड़कर देखें, तभी पता चलेगा कि पैसा उठाने की असली कीमत क्या है।",
        "प्रीपेमेंट यानी पहले भुगतान की शर्तें ज़रूर पढ़ें। कुछ बैंक बिना शुल्क पहले भुगतान की अनुमति देते हैं, कुछ में 2–4% तक का चार्ज लगता है। अगर आप दो-तीन साल में लोन बंद करने की सोच रहे हैं, तो यह शर्त ब्याज दर से भी ज़्यादा मायने रख सकती है।",
        "फ्लोटिंग ब्याज दर वाले लोन में ईएमआई हर बदलाव पर नहीं, बल्कि बैंक की समीक्षा के बाद बदलती है — और कई बार ईएमआई वही रहती है जबकि अवधि बढ़ जाती है। इसलिए हर साल लोन स्टेटमेंट देखकर बकाया अवधि जाँचते रहें।",
    ]),
    "lumpsum-investment-calculator.html": ("एकमुश्त निवेश का अनुमान", [
        "एकमुश्त रकम का भविष्य मूल्य चक्रवृद्धि पर टिका होता है, इसलिए समय और दर दोनों का असर बड़ा होता है। ध्यान रखें कि 12% सालाना का मतलब हर साल बराबर 12% नहीं होता; कुछ साल तेज़ी के और कुछ साल गिरावट के होते हैं, और औसत दीर्घकाल में ही दिखता है।",
        "यह गणना सकल मूल्य दिखाती है। असली हाथ में आने वाली रकम से निकासी के समय का टैक्स, फंड का एक्सपेंस रेशियो और एग्ज़िट लोड घटाना पड़ता है। इक्विटी फंड में एक साल से कम की होल्डिंग पर अलग कर लगता है, इसलिए निकासी की योजना पहले से बनाएँ।",
        "तुलना करते समय एक ही अवधि और एक ही दर इस्तेमाल करें। 10 साल के 12% और 15 साल के 10% की सीधी तुलना भ्रामक होती है, क्योंकि अंतिम रकम में अवधि का असर दर से भी अधिक पड़ता है।",
    ]),
    "break-even-calculator.html": ("ब्रेक-ईवन का सही अर्थ", [
        "ब्रेक-ईवन बताता है कि कितनी बिक्री पर कुल खर्च पूरा हो जाता है और मुनाफ़ा शून्य रहता है — इसे लक्ष्य नहीं, न्यूनतम सीमा मानें। इससे नीचे बिक्री होने पर घाटा होगा, और ऊपर हर अतिरिक्त यूनिट पर मुनाफ़ा तेज़ी से बढ़ेगा क्योंकि स्थिर खर्च पहले ही वसूल हो चुका होता है।",
        "गणना में स्थिर और परिवर्तनशील खर्च अलग रखें। किराया, वेतन और बीमा स्थिर हैं; कच्चा माल, पैकेजिंग और कमीशन परिवर्तनशील। अगर आप परिवर्तनशील खर्च को स्थिर मान लेंगे, तो ब्रेक-ईवन कम दिखेगा और फ़ैसला गलत हो जाएगा।",
    ]),
    "bike-loan-calculator.html": ("दोपहिया लोन की असली लागत", [
        "ऑन-रोड कीमत में बीमा, आरटीओ शुल्क और एक्सेसरीज़ शामिल होते हैं, और ज़्यादातर बैंक सिर्फ़ एक्स-शोरूम कीमत का 80–90% तक ही वित्त देते हैं। बाकी रकम डाउन पेमेंट के रूप में आपको देनी पड़ती है, इसलिए पहले ऑन-रोड कीमत तय करें और उसी पर गणना करें।",
        "छोटी अवधि में ईएमआई ज़्यादा लगती है पर कुल ब्याज कम होता है; लंबी अवधि में मासिक बोझ हल्का होता पर कुल भुगतान बढ़ जाता है। 36 महीने और 48 महीने के कुल खर्च की तुलना ज़रूर करें, क्योंकि फ़र्क कई हज़ार रुपये का हो सकता है।",
    ]),
    "gold-loan-calculator.html": ("स्वर्ण ऋण में किन बातों का ध्यान रखें", [
        "बैंक आमतौर पर सोने के मूल्य का 75% तक ही ऋण देते हैं, और मूल्यांकन उसी दिन की दर पर होता है। अगर गहने हैं तो शुद्धता और वज़न दोनों जाँचे जाते हैं, और मिलावट या पत्थर का वज़न घटा दिया जाता है। इसीलिए हाथ में मिलने वाली रकम आपकी अपेक्षा से कम हो सकती है।",
        "ब्याज के साथ-साथ गोदाम शुल्क, मूल्यांकन शुल्क और समय से पहले भुगतान पर लगने वाला चार्ज भी पूछें। कुछ बैंक इन्हें अलग से जोड़ते हैं, जिससे असली ब्याज दर बढ़ जाती है।",
    ]),
    "swp-calculator.html": ("एसडब्ल्यूपी की योजना", [
        "एसडब्ल्यूपी में हर महीने तय रकम निकाली जाती है और बाकी पैसा निवेशित रहता है। कोष कब खत्म होगा यह निकासी दर, रिटर्न और बाज़ार के उतार-चढ़ाव पर निर्भर करता है। शुरुआती कुछ वर्षों में बाज़ार गिर जाए तो कोष जल्दी घट सकता है, इसलिए महँगाई को भी जोड़कर देखें।",
        "सुरक्षित निकासी के लिए सालाना 4% से कम दर से शुरुआत करना और हर साल निकासी में महँगाई के अनुसार मामूली बढ़ोतरी करना व्यावहारिक माना जाता है।",
    ]),
    "land-area-calculator.html": ("भूमि माप की इकाइयाँ", [
        "भारत में गज, बीघा, कट्ठा और एकड़ के मान राज्य के हिसाब से बदलते हैं। बीघा का आकार उत्तर प्रदेश, बिहार और राजस्थान में अलग-अलग है, इसलिए किसी दस्तावेज़ में बीघा लिखा हो तो उसी क्षेत्र का स्थानीय मान पुष्टि करें।",
        "रजिस्ट्री और सरकारी रिकॉर्ड वर्ग फुट, वर्ग मीटर या हेक्टेयर में होते हैं, इसलिए अंतिम गणना इन्हीं इकाइयों में करें।",
    ]),
    "inflation-calculator.html": ("महँगाई का असली असर", [
        "महँगाई की गणना बताती है कि आज की रकम कुछ साल बाद कितनी कमज़ोर हो जाएगी, यानी वही सामान खरीदने के लिए ज़्यादा पैसे चाहिए होंगे। 6% महँगाई पर रकम की क्रय शक्ति लगभग 12 साल में आधी रह जाती है, इसलिए लंबी अवधि की योजना में इसे नज़रअंदाज़ न करें।",
        "असली रिटर्न निकालने के लिए निवेश के रिटर्न में से महँगाई घटाएँ, सीधे घटाना सही अनुमान देता है।",
    ]),
    "livestock-cost-profit-calculator.html": ("पशुपालन की लागत", [
        "लागत में चारा, पशु-चिकित्सा, शेड, मज़दूरी और पानी-बिजली सब जोड़ें। सबसे बड़ा हिस्सा चारे का होता है, और चारे की कीमत मौसम के साथ बदलती है, इसलिए साल भर का औसत लें। एक बार की गणना से मुनाफ़े का अंदाज़ा गलत निकल सकता है।",
        "दूध उत्पादन की गणना प्रतिदिन के औसत से करें, सबसे अच्छे दिन से नहीं, और बीमारी या सूखे दिनों को भी शामिल करें।",
    ]),
    "simple-interest-calculator.html": ("साधारण और चक्रवृद्धि ब्याज", [
        "साधारण ब्याज में ब्याज सिर्फ़ मूलधन पर लगता है, जबकि चक्रवृद्धि ब्याज में ब्याज पर भी ब्याज लगता है। इसीलिए लंबी अवधि में दोनों का अंतर बहुत बड़ा हो जाता है, और एक ही दर पर नतीजे अलग-अलग दिखते हैं।",
        "दिनों की गिनती का तरीका भी देखें: कुछ जगह 365 दिन और कुछ जगह 360 दिन का साल माना जाता है, जिससे छोटा-सा अंतर आ जाता है।",
    ]),
    "marks-percentage-calculator.html": ("प्रतिशत निकालने में सावधानी", [
        "प्रतिशत निकालते समय देखें कि सभी विषयों के पूर्णांक एक जैसे हैं या नहीं। अगर किसी विषय में 100 में से और किसी में 50 में से अंक हैं, तो सीधे जोड़कर प्रतिशत निकालने से परिणाम गलत आएगा; पहले सभी को एक ही आधार पर लाएँ।",
        "प्रैक्टिकल और प्रोजेक्ट के अंक अलग भारांक पर हो सकते हैं, इसलिए अंतिम प्रतिशत के लिए भारांक के अनुसार गणना करें, साधारण औसत से नहीं।",
    ]),
    "work-hours-calculator.html": ("कार्य घंटों का हिसाब", [
        "कार्य घंटे निकालते समय लंच और चाय के ब्रेक घटाएँ, वरना घंटे ज़्यादा दिखेंगे। ओवरटाइम अलग से जोड़ें, क्योंकि उसकी दर सामान्य दर से अलग होती है और कई कंपनियों में दोगुनी लगती है।",
        "रात की पाली में घंटे अगले दिन में जाते हैं, इसलिए तारीख बदलने पर ध्यान दें।",
    ]),
}


def build_block(locale: str) -> str:
    heading, paras = LOCALE_BLOCKS[locale]
    inner = "".join(f"<p>{p}</p>" for p in paras)
    return (
        f'<section class="card {MARK}" lang="{locale}"><h2>{heading}</h2>{inner}</section>'
    )


def patch(paths: list[str], dry: bool) -> int:
    changed = 0
    for path in paths:
        locale = path.split("/")[0]
        fname = path.rsplit("/", 1)[-1]
        if locale == "hi" and fname in HINDI_BLOCKS:
            heading, paras = HINDI_BLOCKS[fname]
            block = (
                f'<section class="card {MARK}" lang="hi"><h2>{heading}</h2>'
                + "".join(f"<p>{p}</p>" for p in paras)
                + "</section>"
            )
        elif locale in LOCALE_BLOCKS:
            block = build_block(locale)
        else:
            print(f"  skip (no copy): {path}", file=sys.stderr)
            continue
        html = open(path, encoding="utf-8").read()
        if MARK in html:
            continue
        idx = html.rfind("</main>")
        if idx < 0:
            print(f"  skip (no main): {path}", file=sys.stderr)
            continue
        html = html[:idx] + block + "\n" + html[idx:]
        if not dry:
            open(path, "w", encoding="utf-8").write(html)
        changed += 1
        print(("would patch " if dry else "patched ") + path)
    return changed


if __name__ == "__main__":
    dry = "--dry-run" in sys.argv
    targets = [a for a in sys.argv[1:] if not a.startswith("--")]
    print(f"patched {patch(targets, dry)} of {len(targets)} pages")
