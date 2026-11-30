/* Simplified Chinese UI labels for published /zh/ pages.
   Calculator names, formulas, technical acronyms and calculation logic stay unchanged. */
(()=>{'use strict';
const locale=(document.documentElement.lang||'').toLowerCase().split('-')[0];
if(locale!=='zh')return;
const labels={
'Amount (₹)':'金额 (₹)','Amount':'金额','Principal amount':'本金金额','Loan amount':'贷款金额','Loan amount (₹)':'贷款金额 (₹)',
'Annual CTC (₹)':'年度 CTC (₹)','Basic salary as % of CTC':'基本工资占 CTC 的比例 (%)','Employee PF % of basic':'员工 PF（基本工资的百分比）',
'Include gratuity provision (4.81% of basic)':'包含酬金预留（基本工资的 4.81%）','Professional tax per month (₹)':'每月职业税 (₹)',
'Estimated monthly TDS (₹)':'预估每月 TDS (₹)','Monthly investment (₹)':'每月投资金额 (₹)','Assumed annual return (%)':'假设年回报率 (%)',
'Investment period (years)':'投资期限（年）','Contribution timing':'缴款时间','End of each month':'每月月末','Beginning of each month':'每月月初',
'Verified GST rate (%)':'已核实的 GST 税率 (%)','GST rate (%)':'GST 税率 (%)','Calculation':'计算方式',
'Add GST':'加 GST','Remove GST':'拆分 GST','Supply type':'供应类型','Intra-state (CGST + SGST)':'州内交易（CGST + SGST）',
'Inter-state (IGST)':'跨州交易（IGST）','Calculate GST':'计算 GST','Calculate SIP estimate':'计算 SIP 估算','Calculate take-home':'计算实发工资',
'Calculate':'计算','Calculate EMI':'计算 EMI','Calculate result':'计算结果','Reset':'重置','Clear':'清除','Swap':'交换','Convert':'换算',
'Convert units':'换算单位','Calculate percentage':'计算百分比','Search':'搜索','Search Calculator':'搜索计算器',
'Date of birth':'出生日期','Birth date':'出生日期','As of date':'计算截止日期','Start date':'开始日期','End date':'结束日期',
'Investment amount':'投资金额','Monthly deposit':'每月存款','Monthly contribution':'每月缴款','Deposit amount':'存款金额',
'Interest rate':'利率','Interest rate (%)':'利率 (%)','Annual interest rate (%)':'年利率 (%)','Assumed annual rate (%)':'假设年利率 (%)',
'Tenure':'期限','Tenure (years)':'期限（年）','Tenure (months)':'期限（月）','Investment period':'投资期限',
'Duration (years)':'期限（年）','Number of years':'年数','Years':'年','Months':'月','Compounding frequency':'复利频率',
'Compounding':'复利方式','Frequency':'频率','Monthly':'每月','Quarterly':'每季度','Half-yearly':'每半年','Yearly':'每年','Annually':'每年',
'Daily':'每日','One-time':'一次性','Yes':'是','No':'否','Value':'数值','Quantity':'数量','Unit price':'单价','Discount (%)':'折扣 (%)',
'Tax rate (%)':'税率 (%)','From':'从','To':'转换为','Category':'类别','Currency':'货币','Country':'国家/地区',
'Enter values and calculate your illustrative estimate.':'输入数值并计算示例估算结果。',
'Adjust monthly investment from ₹500 to ₹1 lakh':'调整每月投资金额，范围为 ₹500 至 ₹1 lakh',
'Age Calculator':'年龄计算器','What is an age calculator?':'什么是年龄计算器？','How to use this age calculator':'如何使用年龄计算器','How calendar age is calculated':'日历年龄的计算方法','Who should use an age calculator?':'哪些人适合使用年龄计算器？','Inputs explained':'输入项说明','Age calculator guide: years, months and days':'年龄计算指南：年、月与日',
'CTC to In-Hand Salary Calculator India':'印度 CTC 实发工资计算器','Calculate your in-hand salary':'计算实发工资','How CTC breaks down':'CTC 薪资结构说明','CTC to in-hand salary guide: understand your offer':'CTC 实发工资指南：读懂薪资报价','Worked example: why CTC is not monthly take-home pay':'计算示例：为什么 CTC 不等于每月实发工资','Questions to ask HR before accepting an offer':'接受工作邀请前应向 HR 确认的问题','Tax and payroll assumptions':'税务与工资核算假设','Common salary comparison mistakes':'薪资比较中的常见误区','Who should use a CTC to in-hand salary calculator?':'哪些人适合使用 CTC 实发工资计算器？',
'Currency Converter Calculator':'货币换算器','Enter your values':'输入数值','Result':'结果','How to use this calculator':'如何使用此计算器','Formula and method':'公式与计算方法','Understanding the result':'结果说明','Important assumptions and limitations':'重要假设与限制','Frequently asked questions':'常见问题',
'Electricity Bill Calculator by State':'印度各邦电费计算器','What is a electricity bill calculator?':'什么是电费计算器？','How to use this electricity bill calculator':'如何使用电费计算器','Estimate an electricity bill from units':'根据用电量估算电费','Madhya Pradesh electricity bill calculator — FY 2026–27':'中央邦电费计算器 — 2026–27 财年','Electricity bill calculator guide: estimate energy charges':'电费计算指南：估算电能费用','Who should use this electricity bill calculator?':'哪些人适合使用电费计算器？',
'What is an EPF calculator?':'什么是 EPF 计算器？','How to use this EPF calculator':'如何使用 EPF 计算器','Reading an EPF accumulation estimate':'如何理解 EPF 累积金额估算','EPF calculator guide: employee and employer contributions':'EPF 计算指南：员工与雇主缴款','Who should use an EPF calculator?':'哪些人适合使用 EPF 计算器？',
'Fixed Deposit Calculator India':'印度定期存款计算器','What is a fixed deposit calculator?':'什么是定期存款计算器？','How to use this fixed deposit calculator':'如何使用定期存款计算器','Understanding an FD maturity estimate':'如何理解 FD 到期金额估算','Fixed deposit calculator guide: maturity and interest':'定期存款计算指南：到期金额与利息','Worked example: compare deposit terms, not just the headline rate':'示例：比较存款期限，不要只看宣传利率','What to verify in a bank FD':'办理银行 FD 前应核实的信息',
'Fuel Cost Calculator':'燃油费用计算器','Calculate trip fuel cost':'计算旅途燃油费用','What is a fuel cost calculator?':'什么是燃油费用计算器？','How to use this fuel cost calculator':'如何使用燃油费用计算器','Planning a trip fuel budget':'规划旅途燃油预算','Fuel cost calculator guide for trip budgeting':'旅途预算中的燃油费用计算指南','Who should use this fuel cost calculator?':'哪些人适合使用燃油费用计算器？',
'GST Calculator India':'印度 GST 计算器','Current GST rate guidance — Updated: 13 November 2026':'GST 税率说明 — 更新日期：2026 年 11 月 13 日','What is a GST calculator?':'什么是 GST 计算器？','How to use this GST calculator':'如何使用 GST 计算器','GST calculation questions':'GST 计算常见问题','Practical GST example: inclusive and exclusive prices':'GST 实例：含税价与未税价','GST calculation guide for Indian invoices':'印度发票 GST 计算指南',
'HRA Exemption Calculator India':'印度 HRA 免税额计算器','Calculate HRA exemption':'计算 HRA 免税额','HRA exemption formula':'HRA 免税额公式','HRA exemption calculator guide under Indian tax rules':'印度税法下的 HRA 免税额计算指南','Who should use an HRA exemption calculator?':'哪些人适合使用 HRA 免税额计算器？','Common mistakes and practical use':'常见错误与实际使用方法',
'Invoice Calculator':'发票计算器','How this calculator works':'计算器的工作方式','Related tools':'相关工具','Related business calculators':'相关商业计算器',
'Loan Comparison Calculator':'贷款比较计算器','Option A annual interest rate (%)':'方案 A 年利率 (%)','Option A tenure (months)':'方案 A 期限（月）','Option B annual interest rate (%)':'方案 B 年利率 (%)','Option B tenure (months)':'方案 B 期限（月）','Compare loans':'比较贷款方案',
'Loan EMI Calculator':'贷款 EMI 计算器','What is a loan EMI calculator?':'什么是贷款 EMI 计算器？','How to use this loan EMI calculator':'如何使用贷款 EMI 计算器','Loan EMI questions':'贷款 EMI 常见问题','How to compare two loan offers':'如何比较两份贷款报价','Loan EMI guide: principal, interest and repayment':'贷款 EMI 指南：本金、利息与还款','Who should use a loan EMI calculator?':'哪些人适合使用贷款 EMI 计算器？',
'Calculate profit or loss':'计算利润或亏损','What is a profit and loss calculator?':'什么是盈亏计算器？','How to use this profit and loss calculator':'如何使用盈亏计算器','Profit and loss: a worked business example':'盈亏计算商业示例','Profit and loss calculator guide for sales and small businesses':'销售与小型企业盈亏计算指南',
'Calculate PPF maturity':'计算 PPF 到期金额','How PPF interest works':'PPF 利息计算方式','Key PPF rules':'PPF 主要规则','PPF calculator guide: contributions and maturity':'PPF 计算指南：缴款与到期金额','Who should use a PPF calculator?':'哪些人适合使用 PPF 计算器？',
'State / Union Territory':'邦 / 联邦属地','Annual salary / wages (₹) — Madhya Pradesh only':'年度薪资 / 工资 (₹) — 仅适用于中央邦','Monthly professional tax (₹) — other state / custom':'每月职业税 (₹) — 其他邦 / 自定义','Maharashtra statutory employee category':'Maharashtra 法定员工类别','Select category':'选择类别','Men — Schedule I':'男性 — 附表 I','Women — Schedule I':'女性 — 附表 I','Use a verified custom monthly amount':'使用已核实的自定义月度金额','Monthly salary / wages (₹) — Maharashtra only':'每月薪资 / 工资 (₹) — 仅适用于 Maharashtra','Period includes February':'计费期间是否包含 2 月','Number of months':'月数','Professional Tax Calculator':'职业税计算器','State-wise professional tax estimate':'各邦职业税估算','Madhya Pradesh professional tax slabs — 2026–27':'中央邦职业税税档 — 2026–27 财年','Maharashtra professional tax slabs — employees':'Maharashtra 员工职业税税档','Professional tax by state: how to verify your rate':'各邦职业税：如何核实适用税率',
'Calculate profit or loss':'计算利润或亏损','Profit and Loss Calculator':'盈亏计算器','Cost price (₹)':'成本价 (₹)','Selling price (₹)':'售价 (₹)',
'RD Calculator India | Monthly Deposit & Maturity Estimate':'印度 RD 定期存款计算器 | 月度存款与到期金额估算','Calculate RD maturity':'计算 RD 到期金额','What is an RD calculator?':'什么是 RD 计算器？','Worked example: ₹1,000 per month':'计算示例：每月存款 ₹1,000','Five-year RD examples at an assumed 6.7% rate':'假设年利率为 6.7% 的五年 RD 示例','Year-by-year RD maturity schedule':'逐年 RD 到期金额表','RD versus FD':'RD 与 FD 比较','More finance calculators':'更多金融计算器','Who should use an RD calculator?':'哪些人适合使用 RD 计算器？',
'Scientific Calculator Online':'在线科学计算器','Step-by-step calculation':'分步计算','Interactive function graph':'交互式函数图','Scientific calculator functions':'科学计算器功能','Supported functions and syntax':'支持的函数与语法','Scientific calculator examples':'科学计算示例','Calculation method and limitations':'计算方法与限制','Expression':'表达式','Angle mode':'角度模式','Degrees':'度','Radians':'弧度',
'SIP Calculator':'SIP 定投计算器','Calculate your SIP estimate':'计算 SIP 预估收益','What a SIP projection measures':'SIP 预测结果说明','How to use this SIP calculator':'如何使用 SIP 计算器','What this projection leaves out':'此预测未包含的因素','Compare contribution scenarios':'比较不同缴款情景','Why instalment timing changes the estimate':'缴款时间为何影响估算结果',
'Supported unit conversions':'支持的单位换算','How to use the unit converter':'如何使用单位换算器','Conversion accuracy':'换算精度',
'Amount to convert':'要换算的金额','From currency':'源货币','To currency':'目标货币','Exchange rate (target units per source unit)':'汇率（每单位源货币对应的目标货币数量）','Refresh reference rate':'刷新参考汇率',
'Tariff category':'电价类别','Area type':'地区类型','Urban':'城镇','Rural':'农村','Sanctioned load (watts) — required for LV-1.1':'核准负荷（瓦）— LV-1.1 必填','Sanctioned load (0.1 kW blocks) — required above 150 units Example: 11 blocks = 1.1 kW. Use the sanctioned load shown on your bill.':'核准负荷（每档 0.1 kW）— 用电量超过 150 度时必填。示例：11 档 = 1.1 kW。请填写电费单显示的核准负荷。','Monthly consumption (units / kWh)':'每月用电量（度 / kWh）','Other monthly charges / adjustments (₹)':'其他月度费用 / 调整金额 (₹)','Estimate MP Bill':'估算中央邦电费',
'Distance (km)':'行驶距离 (km)','Vehicle mileage (km/L)':'车辆油耗 (km/L)','Fuel price per litre (₹)':'燃油价格（每升，₹）','Calculate trip cost':'计算旅途费用',
'Annual HRA received (₹)':'年度 HRA 收入 (₹)','Annual basic + DA (₹)':'年度基本工资 + DA (₹)','Annual rent paid (₹)':'年度租金支出 (₹)','Do you live in a metro city (Delhi/Mumbai/Kolkata/Chennai)?':'您是否居住在大都会城市（Delhi / Mumbai / Kolkata / Chennai）？','Calculate exemption':'计算免税额',
'Yearly deposit (₹)':'每年存款金额 (₹)','Interest rate (% p.a.)':'年利率 (%)','Calculate maturity':'计算到期金额',
'Option A annual interest rate (%)':'方案 A 年利率 (%)','Option A tenure (months)':'方案 A 期限（月）','Option B annual interest rate (%)':'方案 B 年利率 (%)','Option B tenure (months)':'方案 B 期限（月）',
'X% of Y':'Y 的 X%','X as a percentage of Y':'X 占 Y 的百分比','Percentage change':'百分比变化','Percentage difference':'百分比差异',
'USD · US Dollar':'美元（USD）','INR · Indian Rupee':'印度卢比（INR）','EUR · Euro':'欧元（EUR）','GBP · British Pound':'英镑（GBP）','AED · UAE Dirham':'阿联酋迪拉姆（AED）','CAD · Canadian Dollar':'加拿大元（CAD）','AUD · Australian Dollar':'澳大利亚元（AUD）','JPY · Japanese Yen':'日元（JPY）','SGD · Singapore Dollar':'新加坡元（SGD）','CHF · Swiss Franc':'瑞士法郎（CHF）','CNY · Chinese Yuan':'人民币（CNY）','NZD · New Zealand Dollar':'新西兰元（NZD）','SAR · Saudi Riyal':'沙特里亚尔（SAR）'
};
Object.assign(labels,{
'Formula and calculation method':'公式与计算方法','Worked example':'计算示例','Important information':'重要信息',
'Frequently asked questions':'常见问题','More free calculators':'更多免费计算器','Inputs explained':'输入项说明',
'Common mistakes and practical use':'常见错误与实际应用','Related calculators':'相关计算器','Result':'结果',
'How to use this calculator':'如何使用此计算器','Understanding the result':'结果说明',
'Important assumptions and limitations':'重要假设与限制','How this calculator works':'计算器的工作方式',
'Related tools':'相关工具','Related business calculators':'相关商业计算器',
'Sources, assumptions and limitations':'来源、假设与限制','Worked illustration':'计算示例',
'Worked example: ₹1,000 per month':'计算示例：每月存款 ₹1,000','Example':'示例','Privacy and limitations':'隐私与限制',
'Use dates consistently':'统一使用日期格式','Choose and verify dates carefully':'谨慎选择并核实日期',
'Why official eligibility can differ':'为什么官方资格认定可能不同',
'Common mistakes and real-life use':'常见错误与实际应用',
'How take-home salary is calculated':'实发工资的计算方法',
'Common parts of a CTC package':'CTC 薪资包的常见组成','Why CTC and bank credit differ':'CTC 与银行实际到账金额为何不同',
'How to read an offer letter':'如何阅读录用通知书','Compare offers consistently':'以一致标准比较薪资报价',
'Limitations':'使用限制','What to verify':'需要核实的事项',
'How the HRA exemption is calculated':'HRA 免税额的计算方法',
'How the common HRA calculation is structured':'常见 HRA 计算方式','Inputs to organise':'需要整理的输入资料',
'Keep supporting records':'保留相关证明文件','Regime and special situations':'税制与特殊情况',
'What changes the result?':'哪些因素会改变结果？',
'Five-year RD examples at an assumed 6.7% rate':'假设年利率为 6.7% 的五年 RD 示例',
'Year-by-year RD maturity schedule':'逐年 RD 到期金额表','RD versus FD':'RD 与 FD 比较',
'Calculate your SIP estimate':'计算 SIP 预估收益','What a SIP projection measures':'SIP 预测结果说明',
'What this projection leaves out':'此预测未包含的因素','Compare contribution scenarios':'比较不同缴款情景',
'Why instalment timing changes the estimate':'缴款时间为何影响估算结果',
'Rupee-cost averaging is not a return formula':'卢比成本平均法并非收益计算公式',
'Nominal rate and compounding convention':'名义利率与复利计算约定',
'Choosing assumptions responsibly':'合理选择计算假设',
'SIP guides and related calculators':'SIP 指南与相关计算器','How the SIP estimate is calculated':'SIP 估算方法',
'Step-by-step calculation':'分步计算','Interactive function graph':'交互式函数图',
'Scientific calculator functions':'科学计算器功能','Supported functions and syntax':'支持的函数与语法',
'Scientific calculator examples':'科学计算示例','Calculation method and limitations':'计算方法与限制',
'Is this a free scientific calculator online?':'这是免费的在线科学计算器吗？',
'What is the difference between degrees and radians?':'角度与弧度有什么区别？',
'Can I enter an expression with brackets?':'可以输入带括号的表达式吗？',
'Does it show step-by-step working?':'它会显示分步计算过程吗？','Can it graph functions?':'可以绘制函数图像吗？',
'Calculate profit or loss':'计算利润或亏损','What is a profit and loss calculator?':'什么是盈亏计算器？',
'How to use this profit and loss calculator':'如何使用盈亏计算器',
'Profit and loss: a worked business example':'盈亏计算商业示例','Costs that may be missing':'可能遗漏的成本',
'Profit and loss calculator guide for sales and small businesses':'销售与小型企业盈亏计算指南',
'Profit, loss and percentage formulas':'利润、亏损与百分比公式','Costs often missed':'容易遗漏的成本',
'Use the result in pricing':'将结果用于定价','Calculate PPF maturity':'计算 PPF 到期金额',
'How PPF interest works':'PPF 利息计算方式','Key PPF rules':'PPF 主要规则',
'PPF calculator guide: contributions and maturity':'PPF 计算指南：缴款与到期金额',
'How a PPF projection works':'PPF 预测方法','Why timing matters':'缴款时间为何重要',
'PPF planning checklist':'PPF 规划清单','Tax and eligibility':'税务与资格','State-wise professional tax estimate':'各邦职业税估算',
'Madhya Pradesh professional tax slabs — 2026–27':'中央邦职业税税档 — 2026–27 财年',
'Maharashtra professional tax slabs — employees':'Maharashtra 员工职业税税档',
'Professional tax by state: how to verify your rate':'各邦职业税：如何核实适用税率',
'How to use this fuel cost calculator':'如何使用燃油费用计算器',
'Calculate trip fuel cost':'计算旅途燃油费用','What is a fuel cost calculator?':'什么是燃油费用计算器？',
'Planning a trip fuel budget':'规划旅途燃油预算','Why actual fuel cost can vary':'实际燃油费用为何可能不同',
'Fuel cost calculator guide for trip budgeting':'旅途预算中的燃油费用计算指南',
'Fuel consumption formula':'燃油消耗公式','Choose a realistic mileage assumption':'选择合理的车辆油耗假设',
'Trip-planning checklist':'行程规划清单','Compare scenarios consistently':'以一致条件比较方案',
'Units and limitations':'单位与限制','Estimate an electricity bill from units':'根据用电量估算电费',
'Madhya Pradesh electricity bill calculator — FY 2026–27':'中央邦电费计算器 — 2026–27 财年',
'Why the bill may differ':'实际电费为何可能不同',
'Electricity bill calculator guide: estimate energy charges':'电费计算指南：估算电能费用',
'Basic electricity consumption formula':'基本用电量计算公式','Estimate household usage':'估算家庭用电量',
'Understand the tariff':'了解电价标准','Check the estimate against your bill':'将估算结果与账单核对',
'What to verify with the bank':'向银行核实哪些事项',
'Fixed deposit calculator guide: maturity and interest':'定期存款计算指南：到期金额与利息',
'How cumulative FD maturity is estimated':'累积型 FD 到期金额的估算方法',
'Cumulative versus periodic payout':'本息累积与定期付息的区别',
'Example variables':'示例变量','What to compare':'比较哪些项目',
'Tax and calculation limits':'税务与计算限制',
'Worked example: compare deposit terms, not just the headline rate':'示例：比较存款期限，不要只看宣传利率',
'What to verify in a bank FD':'办理银行 FD 前应核实的信息',
'Tax, TDS and deposit protection':'税务、TDS 与存款保障','Common comparison mistakes':'比较时的常见错误',
'Reading an EPF accumulation estimate':'如何理解 EPF 累积金额估算',
'EPF calculator guide: employee and employer contributions':'EPF 计算指南：员工与雇主缴款',
'Inputs that affect an EPF estimate':'影响 EPF 估算的输入项',
'How compounding affects the balance':'复利如何影响账户余额','Verify these details':'核实这些资料',
'Why actual balances can differ':'实际余额为何可能不同',
'Practical GST example: inclusive and exclusive prices':'GST 实例：含税价与未税价',
'GST calculation guide for Indian invoices':'印度发票 GST 计算指南',
'Adding GST to a base amount':'在未税金额上加 GST','Extracting GST from an inclusive price':'从含税价格中拆分 GST',
'Checklist before relying on the result':'使用结果前的核对清单',
'Common mistakes and use cases':'常见错误与使用场景',
'Limits of this tool':'此工具的使用限制','GST calculator with CGST, SGST and IGST':'支持 CGST、SGST 与 IGST 的 GST 计算器',
'HRA exemption calculator guide under Indian tax rules':'印度税法下的 HRA 免税额计算指南',
'How the common HRA calculation is structured':'常见 HRA 计算方式','Inputs to organise':'需要整理的输入资料',
'Keep supporting records':'保留相关证明文件','Regime and special situations':'税制与特殊情况',
'Loan Comparison Calculator':'贷款比较计算器','How to compare two loan offers':'如何比较两份贷款报价',
'Costs that may sit outside the EMI':'EMI 之外可能产生的费用',
'Loan EMI guide: principal, interest and repayment':'贷款 EMI 指南：本金、利息与还款',
'EMI formula explained':'EMI 公式说明','Compare loan offers fairly':'公平比较贷款报价',
'Why a lower EMI can cost more':'为什么较低 EMI 可能导致更高总成本',
'Who should use a loan EMI calculator?':'哪些人适合使用贷款 EMI 计算器？',
'Enter your values':'输入数值','How to use this age calculator':'如何使用年龄计算器',
'What is an age calculator?':'什么是年龄计算器？','How calendar age is calculated':'日历年龄的计算方法',
'Who should use an age calculator?':'哪些人适合使用年龄计算器？',
'Age calculator guide: years, months and days':'年龄计算指南：年、月与日',
'What is an EPF calculator?':'什么是 EPF 计算器？','How to use this EPF calculator':'如何使用 EPF 计算器',
'What is a fixed deposit calculator?':'什么是定期存款计算器？',
'How to use this fixed deposit calculator':'如何使用定期存款计算器',
'What is a GST calculator?':'什么是 GST 计算器？','How to use this GST calculator':'如何使用 GST 计算器',
'What is a loan EMI calculator?':'什么是贷款 EMI 计算器？',
'How to use this loan EMI calculator':'如何使用贷款 EMI 计算器'
});

Object.assign(labels,{
'Related industry calculators':'相关行业计算器','Who should use an FD calculator?':'哪些人适合使用 FD 计算器？',
'GST Calculator':'GST 计算器','Calculation result':'计算结果','How this result was calculated':'本结果的计算方法',
'Result chart':'结果图表','Check before using the result':'使用结果前请先核对',
'Who should use this GST calculator?':'哪些人适合使用 GST 计算器？',
'How the PPF estimate is calculated':'PPF 估算方法','Limits':'使用限制',
'Who should use this SIP calculator?':'哪些人适合使用 SIP 计算器？'
});

Object.assign(labels,{
'Domestic LV-1.2 — standard metered':'居民用电 LV-1.2 — 标准电表计费',
'LV-1.1 — sanctioned load ≤100 W and use ≤30 units':'LV-1.1 — 核准负荷不超过 100 W 且用电量不超过 30 度',
'Sanctioned load (0.1 kW blocks) — required above 150 units':'核准负荷（每档 0.1 kW）— 用电量超过 150 度时必填',
'Example: 11 blocks = 1.1 kW. Use the sanctioned load shown on your bill.':'示例：11 档 = 1.1 kW。请填写电费单显示的核准负荷。',
'Estimated energy charges':'预估电能费用','Fixed charge':'固定费用',
'Other entered charges / adjustments':'其他已填费用 / 调整金额','Estimated subtotal':'预估小计',
'Estimated professional tax':'预估职业税','Madhya Pradesh employee annual slabs and Maharashtra employee monthly salary slabs are built in. For other states, enter an amount verified from the relevant state authority.':'系统已配置中央邦员工年度税档与马哈拉施特拉邦员工月度薪资税档。其他邦请填写经当地主管部门核实的金额。',
'Andhra Pradesh':'安得拉邦','Arunachal Pradesh':'阿鲁纳恰尔邦','Assam':'阿萨姆邦','Bihar':'比哈尔邦',
'Chhattisgarh':'恰蒂斯加尔邦','Goa':'果阿邦','Gujarat':'古吉拉特邦','Haryana':'哈里亚纳邦',
'Himachal Pradesh':'喜马偕尔邦','Jharkhand':'贾坎德邦','Karnataka':'卡纳塔克邦','Kerala':'喀拉拉邦',
'Madhya Pradesh':'中央邦','Madhya Pradesh — verified employee schedule':'中央邦 — 已核实员工税档',
'Maharashtra':'马哈拉施特拉邦','Maharashtra — verified employee schedule':'马哈拉施特拉邦 — 已核实员工税档',
'Manipur':'曼尼普尔邦','Meghalaya':'梅加拉亚邦','Mizoram':'米佐拉姆邦','Nagaland':'那加兰邦',
'Odisha':'奥迪沙邦','Punjab':'旁遮普邦','Rajasthan':'拉贾斯坦邦','Sikkim':'锡金邦',
'Tamil Nadu':'泰米尔纳德邦','Telangana':'特伦甘纳邦','Tripura':'特里普拉邦',
'Uttar Pradesh':'北方邦','Uttarakhand':'北阿坎德邦','West Bengal':'西孟加拉邦',
'Andaman and Nicobar Islands':'安达曼和尼科巴群岛','Chandigarh':'昌迪加尔',
'Dadra and Nagar Haveli and Daman and Diu':'达德拉-纳加尔哈维利和达曼-第乌',
'Delhi':'德里','Jammu and Kashmir':'查谟和克什米尔','Ladakh':'拉达克',
'Lakshadweep':'拉克沙群岛','Puducherry':'本地治里',
'Maharashtra statutory employee category':'马哈拉施特拉邦法定员工类别'
});

Object.assign(labels,{
'Monthly deposit (₹)':'每月存款金额 (₹)','Additional months':'额外月数',
'Maharashtra statutory employee category':'马哈拉施特拉邦法定员工类别',
'您是否居住在大都会城市（Delhi / Mumbai / Kolkata / Chennai）？':'您是否居住在大都会城市（德里 / 孟买 / 加尔各答 / 金奈）？',
'Maharashtra 法定员工类别':'马哈拉施特拉邦法定员工类别',
'每月薪资 / 工资 (₹) — 仅适用于 Maharashtra':'每月薪资 / 工资 (₹) — 仅适用于马哈拉施特拉邦'
});

const translateTextNode=node=>{
 if(!node||node.nodeType!==Node.TEXT_NODE)return;
 const original=node.nodeValue||'';
 const trimmed=original.trim();
 if(!trimmed||!Object.hasOwn(labels,trimmed))return;
 const start=original.indexOf(trimmed);
 node.nodeValue=original.slice(0,start)+labels[trimmed]+original.slice(start+trimmed.length);
};
const translateElement=element=>{
 if(!element||element.nodeType!==Node.ELEMENT_NODE)return;
 if(element.matches('label,button,option,summary,h1,h2,h3,p,[role="status"],[aria-live]')){
   for(const child of element.childNodes)translateTextNode(child);
 }
 for(const attr of ['placeholder','aria-label','title']){
   const value=element.getAttribute(attr);
   if(value&&Object.hasOwn(labels,value))element.setAttribute(attr,labels[value]);
 }
};
const scan=root=>{
 if(!root)return;
 if(root.nodeType===Node.ELEMENT_NODE)translateElement(root);
 if(root.querySelectorAll)root.querySelectorAll('label,button,option,summary,h1,h2,h3,p,[role="status"],[aria-live],input,select,textarea').forEach(translateElement);
};
const start=()=>{
 scan(document.body);
 if(typeof MutationObserver==='undefined'||!document.body)return;
 const observer=new MutationObserver(records=>{
   for(const record of records){
     if(record.type==='childList')record.addedNodes.forEach(node=>{if(node.nodeType===Node.ELEMENT_NODE)scan(node);else translateTextNode(node);});
     else if(record.type==='characterData')translateTextNode(record.target);
     else if(record.type==='attributes')translateElement(record.target);
   }
 });
 observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
