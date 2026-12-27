/* Calendar core for history calculators. Astronomical year numbering (1 BCE = 0). Pure functions, no DOM. */
(function(root){
var F=Math.floor;
function gJDN(y,m,d){var a=F((14-m)/12),y2=y+4800-a,m2=m+12*a-3;return d+F((153*m2+2)/5)+365*y2+F(y2/4)-F(y2/100)+F(y2/400)-32045}
function jJDN(y,m,d){var a=F((14-m)/12),y2=y+4800-a,m2=m+12*a-3;return d+F((153*m2+2)/5)+365*y2+F(y2/4)-32083}
function fromJDN(J,julian){var f=julian?J+1401:J+1401+F((F((4*J+274277)/146097)*3)/4)-38,e=4*f+3,g=F((((e%1461)+1461)%1461)/4),h=5*g+2;
var D=F((h%153)/5)+1,M=((F(h/153)+2)%12)+1,Y=F(e/1461)-4716+F((12+2-M)/12);return{y:Y,m:M,d:D}}
function isLeap(y,julian){return julian?(((y%4)+4)%4===0):((((y%4)+4)%4===0&&((y%100)+100)%100!==0)||((y%400)+400)%400===0)}
function dim(y,m,julian){return[31,isLeap(y,julian)?29:28,31,30,31,30,31,31,30,31,30,31][m-1]}
function valid(y,m,d,julian){return Number.isInteger(y)&&Number.isInteger(m)&&Number.isInteger(d)&&m>=1&&m<=12&&d>=1&&d<=dim(y,m,julian)}
function astro(y,era){return era==='bce'?1-y:y}
function label(y){return y<=0?(1-y)+' BCE':y+' CE'}
function weekday(J){return(((J+1)%7)+7)%7}
var DN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
var MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
function addMonths(y,m,d,k){var t=(m-1)+k,ny=y+F(t/12),nm=(((t%12)+12)%12)+1;return{y:ny,m:nm,d:Math.min(d,dim(ny,nm,false))}}
function ymd(a,b){var months=(b.y-a.y)*12+(b.m-a.m);if(b.d<a.d)months--;var r=addMonths(a.y,a.m,a.d,months);
return{years:F(months/12),months:months%12,days:gJDN(b.y,b.m,b.d)-gJDN(r.y,r.m,r.d),totalDays:gJDN(b.y,b.m,b.d)-gJDN(a.y,a.m,a.d)}}
function century(y){var n=y>=1?y:1-y;return{n:Math.ceil(n/100),bce:y<1}}
function ord(n){var s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])}
root.FCH={gJDN:gJDN,jJDN:jJDN,fromJDN:fromJDN,isLeap:isLeap,dim:dim,valid:valid,astro:astro,label:label,weekday:weekday,DN:DN,MN:MN,ymd:ymd,century:century,ord:ord};
if(typeof module!=='undefined')module.exports=root.FCH;
})(typeof window!=='undefined'?window:globalThis);
