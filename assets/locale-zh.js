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
'Adjust monthly investment from ₹500 to ₹1 lakh':'调整每月投资金额，范围为 ₹500 至 ₹1 lakh'
};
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
 if(element.matches('label,button,option,summary,[role="status"],[aria-live]')){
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
 if(root.querySelectorAll)root.querySelectorAll('label,button,option,summary,[role="status"],[aria-live],input,select,textarea').forEach(translateElement);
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