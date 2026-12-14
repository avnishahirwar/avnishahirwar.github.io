#!/usr/bin/env python3
"""Quality batch 20: computed worked tables and page-specific guidance for the remaining thin chemistry, church-planning and faith-practice pages. Idempotent; --check."""
import datetime as dt,html,math,re,sys
from fractions import Fraction
S,E='<!--fc-batch20:start-->','<!--fc-batch20:end-->'
def ind(x,d=0):
    s=format(round(x,d),'.%df'%d);neg=s.startswith('-');s=s.lstrip('-');ip,_,fp=s.partition('.')
    if len(ip)>3:
        h,t=ip[:-3],ip[-3:];parts=[]
        while len(h)>2:parts.insert(0,h[-2:]);h=h[:-2]
        if h:parts.insert(0,h)
        ip=','.join(parts)+','+t
    return ('-' if neg else '')+ip+('.'+fp if fp else '')
n0=lambda x:format(round(x),',')
def tbl(cap,head,rows):
    th=''.join('<th style="text-align:left;padding:6px;border-bottom:1px solid #d9e0e7">%s</th>'%html.escape(h) for h in head)
    tr=''.join('<tr>'+''.join('<td style="padding:6px;border-bottom:1px solid #eef1f4">%s</td>'%html.escape(str(c)) for c in r)+'</tr>' for r in rows)
    return '<div style="overflow-x:auto"><table style="width:100%%;border-collapse:collapse"><caption style="text-align:left;font-weight:700;margin:8px 0">%s</caption><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>'%(html.escape(cap),th,tr)
D=dt.date;td=dt.timedelta
def easter(y):
    a=y%19;b,c=divmod(y,100);d,e=divmod(b,4);f=(b+8)//25;g=(b-f+1)//3;h=(19*a+b-d-g+15)%30;i,k=divmod(c,4);l=(32+2*e+2*i-h-k)%7;m=(a+11*h+22*l)//451
    mo,da=divmod(h+l-7*m+114,31);return D(y,mo,da+1)
def advent(y):
    d=D(y,11,27)
    while d.weekday()!=6:d+=td(1)
    return d
fd=lambda d:d.strftime('%a %-d %b %Y')
P={}
def add(slug,title,paras,table,faqs):P[slug]=(title,paras,table,faqs)
# ---------- chemistry / science ----------
HL=5730
rows=[('%d%%'%p,n0(-(HL/math.log(2))*math.log(p/100))) for p in (100,90,75,50,25,10,1)]
add('radiocarbon-dating-calculator-carbon-14-dating','Radiocarbon dating: how the age is calculated',
 ['Living things take in carbon-14 from the air, and after death the amount halves about every 5,730 years. If you measure the fraction that remains, the age is t = −(half-life ÷ ln 2) × ln(fraction). A sample with half its original carbon-14 is one half-life old, about 5,730 years.','Radiocarbon labs report ages in years before present, with present fixed at 1950, and calibrate them against tree rings and other records because atmospheric carbon-14 has varied. A simple calculator therefore gives a raw age, not a calibrated calendar date. The method is useful up to roughly 50,000 years, after which too little carbon-14 is left to measure.'],
 tbl('Age by remaining carbon-14 fraction (half-life 5,730 years)',['Fraction remaining','Age (years)'],rows),
 [('Why do labs calibrate radiocarbon ages?','Atmospheric carbon-14 has changed over time, so raw ages are compared with tree-ring and other records to get calendar dates.'),('What half-life should I use?','5,730 years is the accepted value. The older 5,568-year figure is still used for the conventional radiocarbon age.')])
rows=[(a,'%.1f%%'%(100*10**(-a))) for a in (0,0.1,0.3,0.5,1,2,3)]
add('beer-lambert-law-calculator','Absorbance and transmittance: reading the scale',
 ['The Beer-Lambert law says absorbance A equals ε × l × c, where ε is the molar absorptivity, l is the path length (usually 1 cm) and c is the concentration. Transmittance is T = 10^(−A), so each extra absorbance unit cuts the transmitted light by a factor of ten.','Most spectrophotometers are most reliable between about 0.1 and 1 absorbance. Above that, stray light and instrument limits make the relationship curve, so a sample should be diluted. The table shows how fast transmittance falls.'],
 tbl('Absorbance to percent transmittance',['Absorbance','Transmittance'],rows),
 [('Why dilute samples with high absorbance?','Because the straight-line relationship between absorbance and concentration usually fails at high values.'),('What is the usual path length?','1 cm for a standard cuvette. Enter your own if it is different.')])
rows=[(f,f*100,round(f*6.25,2)) for f in (0.5,1.0,1.6,2.4,3.0)]
rows=[('%.1f%%'%n_,'%.2f%%'%(n_*6.25),'%.2f%%'%(n_*5.70),'%.2f%%'%(n_*6.38)) for n_ in (0.5,1.0,1.6,2.4,3.0)]
add('crude-protein-calculator','Crude protein from nitrogen: the conversion factor',
 ['Crude protein is not measured directly. Labs measure nitrogen, for example by the Kjeldahl or Dumas method, and multiply by a factor. The usual general factor is 6.25, because proteins contain about 16% nitrogen. Some foods have their own factors: 5.70 is often used for wheat and 6.38 for milk and dairy products.','The word crude matters, because the number also counts non-protein nitrogen. Use the factor that matches your standard or feed table, and say which one you used when you report the result.'],
 tbl('Crude protein for several nitrogen values',['Nitrogen','× 6.25 (general)','× 5.70 (wheat)','× 6.38 (dairy)'],rows),
 [('Why 6.25?','Proteins are about 16% nitrogen, and 100 ÷ 16 is 6.25.'),('Is crude protein the same as true protein?','No. It includes any non-protein nitrogen in the sample.')])
rows=[('%s × Km'%k,'%.1f%%'%(100*k/(1+k))) for k in (0.1,0.5,1,2,5,10)]
add('michaelis-menten-equation-calculator','Reading the Michaelis-Menten curve',
 ['The Michaelis-Menten equation v = Vmax[S] ÷ (Km + [S]) describes how an enzyme\'s rate rises with substrate concentration. Km is the concentration at which the rate is half of Vmax, so it gives a quick sense of how strongly the enzyme binds the substrate.','The table shows the rate as a share of Vmax. At a substrate concentration of Km the rate is 50% of Vmax, at ten times Km it is about 91%, and the rate never quite reaches Vmax. That is why assays are usually run well above or near Km depending on what you want to measure.'],
 tbl('Rate as a percentage of Vmax',['Substrate concentration','v as % of Vmax'],rows),
 [('What does a low Km mean?','The enzyme reaches half its maximum rate at a low substrate concentration, which suggests tight binding.'),('Can v ever equal Vmax?','Only as the substrate concentration becomes very large.')])
R1,C1,R2,C2=0.10,0.0,0.52,10.0
sl=(R2-R1)/(C2-C1)
add('calibration-curve-calculator','Using a two-point calibration line',
 ['A calibration curve links an instrument reading to a known concentration. With two standards, the slope is (R2 − R1) ÷ (C2 − C1) and the intercept is R1 − slope × C1. An unknown sample with reading R then has concentration (R − intercept) ÷ slope.','For example, a blank of 0 mg/L reads 0.10 and a 10 mg/L standard reads 0.52, so the slope is %.3f per mg/L. A sample that reads 0.31 has a concentration of %.1f mg/L. Real methods use at least five standards and check the fit, so a two-point line is a quick estimate.'%(sl,(0.31-R1)/sl)],
 tbl('Readings and concentration for a line with slope %.3f and intercept 0.10'%sl,['Reading','Concentration (mg/L)'],[(r,'%.1f'%((r-R1)/sl)) for r in (0.10,0.20,0.31,0.40,0.52)]),
 [('Why use more than two standards?','More standards let you check linearity and detect a bad point.'),('Can I use readings outside the standards?','Treat them with care. Extrapolation beyond the standards is less reliable.')])
M,F=63.546,96485.33212
rows=[(m,'%.3f g'%(2*3600*m/(2*F)) if False else '') for m in ()]
def el(I,t,Mm,nn):return I*t*Mm/(nn*F)
rows=[('Copper (Cu²⁺)',63.546,2,'%.3f'%el(2,3600,63.546,2)),('Silver (Ag⁺)',107.868,1,'%.3f'%el(2,3600,107.868,1)),('Aluminium (Al³⁺)',26.982,3,'%.3f'%el(2,3600,26.982,3)),('Zinc (Zn²⁺)',65.38,2,'%.3f'%el(2,3600,65.38,2))]
add('electrolysis-calculator',"Faraday's law in practice",
 ["Faraday's law of electrolysis gives the mass deposited as m = I × t × M ÷ (n × F), where I is current in amperes, t is time in seconds, M is molar mass, n is the number of electrons per ion and F is 96,485 coulombs per mole of electrons.",'The table shows the mass deposited by a steady 2 A current in one hour. Copper needs two electrons per ion and gives %s g, while silver needs one and gives about %s g. Real processes deposit less than the ideal amount because some current goes into side reactions, which is why industrial plating quotes a current efficiency.'%('%.3f'%el(2,3600,63.546,2),'%.3f'%el(2,3600,107.868,1))],
 tbl('Ideal mass deposited at 2 A for 1 hour',['Metal','Molar mass (g/mol)','Electrons per ion','Mass (g)'],rows),
 [('Why is the real mass lower?','Side reactions use part of the current, so the efficiency is below 100%.'),('Do I enter time in seconds?','Convert hours to seconds by multiplying by 3,600.')])
add('electron-configuration-calculator','Filling order and the chromium and copper exceptions',
 ['Electrons fill subshells in order of increasing energy, roughly 1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p, 5s, 4d, 5p, 6s. An s subshell holds 2 electrons, p holds 6 and d holds 10. Iron (26 electrons) is [Ar] 4s² 3d⁶.','Chromium and copper are well-known exceptions. Chromium is [Ar] 3d⁵ 4s¹ and copper is [Ar] 3d¹⁰ 4s¹, because half-filled and full d subshells are slightly more stable. Other elements also break the simple order, so use a reference for heavier atoms.'],
 tbl('Example ground-state configurations',['Element','Atomic number','Configuration'],[('Carbon',6,'[He] 2s² 2p²'),('Sodium',11,'[Ne] 3s¹'),('Iron',26,'[Ar] 4s² 3d⁶'),('Chromium',24,'[Ar] 3d⁵ 4s¹'),('Copper',29,'[Ar] 3d¹⁰ 4s¹')]),
 [('Why is 4s filled before 3d?','The 4s level has slightly lower energy in neutral atoms, although it loses its electrons first when ions form.'),('Does the tool cover every exception?','It covers the common Cr and Cu exceptions. Check a reference for others.')])
add('saponification-value-calculator','What the saponification value tells you',
 ['The saponification value is the milligrams of potassium hydroxide needed to saponify one gram of fat or oil. In a back titration, SV = (blank − sample) × normality × 56.1 ÷ sample mass. The number is higher for fats made of short-chain fatty acids.','Coconut oil has a very high value, typically in the high 200s, while olive oil is typically in the 180s to 190s. Soap makers use the value to work out how much lye a recipe needs, and food labs use it to compare oils.'],
 tbl('Example titration (0.5 N KOH, 1.00 g sample, blank 40.0 mL)',['Sample titre (mL)','Volume used (mL)','SV (mg KOH/g)'],[(t,'%.1f'%(40.0-t),'%.1f'%((40.0-t)*0.5*56.1/1.0)) for t in (20.0,25.0,30.0,33.0)]),
 [('What does a high value mean?','The oil is made of shorter fatty acids, so more KOH is needed per gram.'),('Why is a blank titration needed?','It measures the KOH that is not used by the sample, which is the reference for the difference.')])
rho=4*63.546/(6.02214076e23*(361e-10)**3)
add('cubic-cell-calculator','Density from a cubic unit cell',
 ['For a cubic crystal, density = Z × M ÷ (N_A × a³). Z is the number of atoms per unit cell, 1 for simple cubic, 2 for body-centred and 4 for face-centred cubic. M is the molar mass, N_A is Avogadro\'s number and a is the cell edge.','Copper is face-centred cubic with a cell edge of about 361 pm. With Z = 4 and M = 63.546 g/mol the calculated density is %.2f g/cm³, close to the measured 8.96 g/cm³. Differences between calculated and measured values point to defects or impurities.'%(rho)],
 tbl('Atoms per cubic unit cell',['Structure','Z','Example'],[('Simple cubic',1,'Polonium'),('Body-centred cubic',2,'Iron (room temperature), sodium'),('Face-centred cubic',4,'Copper, aluminium, gold')]),
 [('Why is Z = 4 for face-centred cubic?','8 corners × 1/8 plus 6 faces × 1/2 gives 4 atoms per cell.'),('What unit is the cell edge in?','Convert it to centimetres before use. 361 pm is 3.61 × 10⁻⁸ cm.')])
mC,mH=44.01,18.015;ms=1.000
co2=2/46.07*mC;h2o=3/46.07*mH
add('combustion-analysis-calculator','Finding an empirical formula from combustion data',
 ['In combustion analysis, a sample is burned and the carbon dioxide and water are weighed. Moles of C equal mass CO₂ ÷ 44.01, and moles of H equal 2 × mass H₂O ÷ 18.015. If the compound contains oxygen, its mass is found by subtracting the carbon and hydrogen masses from the sample mass.','For a 1.000 g sample that gives %.3f g of CO₂ and %.3f g of water, the carbon is 0.0434 mol and the hydrogen is 0.1302 mol. Oxygen by difference is 0.0217 mol. The ratio is 2 : 6 : 1, so the empirical formula is C₂H₆O, which is the formula of ethanol.'%(co2,h2o)],
 tbl('Mole ratio from the example',['Element','Moles','Ratio to smallest'],[('C','%.4f'%(co2/mC),'2.0'),('H','%.4f'%(2*h2o/mH),'6.0'),('O','%.4f'%((ms-co2/mC*12.011-2*h2o/mH*1.008)/15.999),'1.0')]),
 [('Does the method find the molecular formula?','Not alone. It gives the empirical formula and you need the molar mass to find the molecular formula.'),('Why is oxygen found by difference?','Because oxygen in the products also comes from the air used to burn the sample.')])
def comb(x,y):
    a=Fraction(x)+Fraction(y,4);h=Fraction(y,2)
    m=1
    for q in (a.denominator,):m=m*q//math.gcd(m,q)
    return int(m),int(m*x),int(h*m),int(a*m)
rows=[]
for nm,x,y in (('Methane CH₄',1,4),('Ethane C₂H₆',2,6),('Propane C₃H₈',3,8),('Butane C₄H₁₀',4,10),('Ethene C₂H₄',2,4),('Octane C₈H₁₈',8,18)):
    f,c,w,o=comb(x,y);rows.append((nm,'%d %s + %d O₂ → %d CO₂ + %d H₂O'%(f,nm.split()[1],o,c,w)))
add('combustion-reaction-calculator','Balancing hydrocarbon combustion',
 ['Complete combustion of a hydrocarbon CxHy gives carbon dioxide and water: CxHy + (x + y/4) O₂ → x CO₂ + (y/2) H₂O. When the oxygen coefficient is a fraction, multiply every term to get the smallest whole numbers. Octane, for example, needs 12.5 O₂ per molecule, so the balanced equation is written for two molecules.','The table lists balanced equations for common fuels. They assume complete combustion, which needs enough oxygen. With too little oxygen the products include carbon monoxide or soot, and the equation changes.'],
 tbl('Balanced complete combustion equations',['Fuel','Balanced equation'],rows),
 [('Why are some coefficients doubled?','Fractional coefficients are removed so every number is a whole number.'),('Is this the same as incomplete combustion?','No. Incomplete combustion gives CO or carbon and needs a different equation.')])
add('isoelectric-point-calculator','Isoelectric point of an amino acid',
 ['The isoelectric point (pI) is the pH at which a molecule carries no net charge. For a simple amino acid with two ionisable groups it is the average of the two pKa values. For acidic and basic amino acids, average the two pKa values that surround the neutral form.','Glycine has pKa values of 2.34 and 9.60, so its pI is 5.97. Glutamic acid, which has an acidic side chain, uses 2.19 and 4.25 for a pI of 3.22. Lysine, with a basic side chain, uses 8.95 and 10.53 for a pI of 9.74. pKa values differ slightly between sources, so the last digit may vary.'],
 tbl('pI from pKa values',['Amino acid','pKa values used','pI'],[('Glycine','2.34 and 9.60','5.97'),('Alanine','2.34 and 9.69','6.02'),('Glutamic acid','2.19 and 4.25','3.22'),('Lysine','8.95 and 10.53','9.74')]),
 [('Why does pI matter?','Proteins are least soluble near their pI, which is used in electrophoresis and precipitation.'),('Is the answer exact?','It is an estimate from the pKa values you enter.')])
add('miller-indices-calculator','Finding Miller indices step by step',
 ['Miller indices describe the orientation of a crystal plane. To find them, take the intercepts of the plane with the three axes in units of the cell edges, take reciprocals, and clear fractions to the smallest whole numbers. A plane parallel to an axis has an infinite intercept, so its reciprocal is 0.','A plane with intercepts 1, 1, 1 gives (1 1 1). A plane with intercepts 1, 2, ∞ gives reciprocals 1, ½, 0, and multiplying by 2 gives (2 1 0). Negative intercepts are written with a bar over the number.'],
 tbl('Examples',['Intercepts (a, b, c)','Reciprocals','Miller indices'],[('1, 1, 1','1, 1, 1','(1 1 1)'),('1, 2, ∞','1, 1/2, 0','(2 1 0)'),('1, ∞, ∞','1, 0, 0','(1 0 0)'),('1/2, 1, ∞','2, 1, 0','(2 1 0)'),('1, 1, ∞','1, 1, 0','(1 1 0)')]),
 [('Why use reciprocals?','They avoid infinity for planes parallel to an axis and give small whole numbers.'),('Do (hkl) and {hkl} mean the same?','No. (hkl) is one plane and {hkl} is the family of equivalent planes.')])
rows=[('Benzene C₆H₆',6,6,0,0),('Cyclohexene C₆H₁₀',6,10,0,0),('Ethanol C₂H₆O',2,6,0,0),('Pyridine C₅H₅N',5,5,1,0),('Chlorobenzene C₆H₅Cl',6,5,0,1)]
add('degree-of-unsaturation-calculator','Counting rings and double bonds',
 ['The degree of unsaturation is (2C + 2 + N − H − X) ÷ 2, where X is the number of halogens. Oxygen and sulfur do not change the count. Each degree is either a ring or a pi bond, so a value of 4 suggests an aromatic ring because benzene has one ring and three double bonds.','The table works through common molecules. A value of 0 means a saturated acyclic compound, and a non-integer result means the formula or the entered counts are not valid for a neutral molecule.'],
 tbl('Degree of unsaturation examples',['Compound','C','H','N','X','Degree'],[(n,c,h,nn,x,int((2*c+2+nn-h-x)/2)) for n,c,h,nn,x in rows]),
 [('Does oxygen affect the value?','No. Oxygen and sulfur are divalent and do not change it.'),('What does 4 usually mean?','Often a benzene ring, but it can also be other combinations of rings and double bonds.')])
dH=-411;atom=107;IE=496;half=121;EA=-349
add('lattice-energy-calculator','Lattice energy from a Born-Haber cycle',
 ['The Born-Haber cycle links the lattice energy to measurable quantities. For a 1:1 ionic solid, ΔH_lattice (formation) = ΔHf − [atomisation + ionisation energy + ½ bond dissociation + electron affinity], using signs as listed.','For sodium chloride, ΔHf is %d kJ/mol, sodium atomisation is +%d, ionisation energy is +%d, half the Cl–Cl bond energy is +%d and the electron affinity of chlorine is %d. The sum is %d, so the lattice energy is %d − %d = %d kJ/mol, close to the accepted value of about −787 kJ/mol.'%(dH,atom,IE,half,EA,atom+IE+half+EA,dH,atom+IE+half+EA,dH-(atom+IE+half+EA))],
 tbl('Born-Haber steps for NaCl (kJ/mol)',['Step','Value'],[('Atomisation of Na',atom),('Ionisation of Na',IE),('½ Cl–Cl dissociation',half),('Electron affinity of Cl',EA),('Sum of these steps',atom+IE+half+EA),('Formation enthalpy of NaCl',dH),('Lattice energy (formation)',dH-(atom+IE+half+EA))]),
 [('Why is lattice energy negative?','Because energy is released when gaseous ions form the solid.'),('Does the result depend on data tables?','Yes. Small differences between tables change the last digits.')])
def slater(Z,same,n1,inner):S=0.35*same+0.85*n1+1.0*inner;return S,Z-S
rows=[('Sodium 3s',11,0,8,2),('Chlorine 3p',17,6,8,2),('Carbon 2p',6,3,2,0),('Potassium 4s',19,0,8,10)]
add('effective-nuclear-charge-calculator',"Slater's rules for effective nuclear charge",
 ['Effective nuclear charge is Zeff = Z − S, where S is the shielding. For an ns or np electron, Slater\'s rules give 0.35 for each other electron in the same shell, 0.85 for each electron in the shell one below and 1.00 for each electron deeper.','Sodium\'s 3s electron has Z = 11 and shielding 8 × 0.85 + 2 × 1.00 = 8.8, so Zeff = 2.2. Chlorine\'s 3p electron has shielding 6 × 0.35 + 8 × 0.85 + 2 × 1.00 = 10.9 and Zeff = 6.1. The larger Zeff explains why chlorine is much smaller than sodium.'],
 tbl('Zeff by Slater\'s rules',['Electron','Z','Shielding S','Zeff'],[(n,Z,'%.2f'%slater(Z,s,n1,i)[0],'%.2f'%slater(Z,s,n1,i)[1]) for n,Z,s,n1,i in rows]),
 [('Are Slater\'s rules exact?','No. They are a simple approximation that works well for trends.'),('What changes for d electrons?','The rules differ for d and f electrons, so use a reference for those.')])
U=0.05/6220*0.001*1e6/0.1
add('enzyme-activity-calculator','Converting a rate of absorbance change to units',
 ['Enzyme activity in U/mL is the micromoles of substrate converted per minute per millilitre of enzyme solution. From a spectrophotometer rate, activity = (ΔA/min ÷ ε × l) × reaction volume (L) × 10⁶ ÷ sample volume (mL). NADH, for example, has ε of 6,220 L/mol/cm at 340 nm.','If the absorbance falls by 0.05 per minute in a 1 cm cuvette with a total volume of 1.0 mL and 0.1 mL of sample, the activity is %.4f U/mL. The result changes directly with the volume of sample, so record the dilution.'%U],
 tbl('Activity for different rates (ε = 6,220, 1 cm, 1.0 mL reaction, 0.1 mL sample)',['ΔA per minute','Activity (U/mL)'],[(r,'%.4f'%(r/6220*0.001*1e6/0.1)) for r in (0.01,0.02,0.05,0.10,0.20)]),
 [('What is one unit?','One unit converts one micromole of substrate per minute under defined conditions.'),('Why does path length matter?','Absorbance is proportional to the path length, so use your cuvette\'s value.')])
# ---------- faith practice / units ----------
rows=[(k,'%d min'%(k*24),'%.1f h'%(k*24/60)) for k in (1,2,5,10,30,60)]
add('hindu-time-unit-converter','Ghatika, pala and vipala explained',
 ['Traditional Indian timekeeping divides the day into 60 ghatikas (also called nadikas). One ghatika is 24 minutes, one pala is 24 seconds and one vipala is 0.4 seconds. So 60 ghatikas make 24 hours, and 60 palas make one ghatika.','Panchangs still quote muhurta and tithi timings in these units, and the table shows how a ghatika count converts to modern minutes. A muhurta, another traditional unit, is 2 ghatikas or 48 minutes.'],
 tbl('Ghatikas to minutes and hours',['Ghatikas','Minutes','Hours'],rows),
 [('How many ghatikas make a day?','60, which gives 24 hours at 24 minutes each.'),('How long is a muhurta?','48 minutes, or two ghatikas.')])
rows=[(k,'%.0f km'%(k*3),'%.1f yojana'%(k/4)) for k in (1,2,4,10,40,100)]
add('yojana-kos-to-kilometers-converter','Why yojana and kos have more than one value',
 ['A kos is an old Indian measure of distance and a yojana is usually four kos. This page uses 1 kos as 3 km and 1 yojana as 12 km. Historical sources use different values: a kos is variously about 2 to 4 km, and a yojana ranges from roughly 8 to 15 km depending on the text and region.','Because of this, a converted distance should be read as an approximation tied to the chosen convention. The table shows the default factors in use.'],
 tbl('Kos to kilometres and yojana (1 kos = 3 km)',['Kos','Kilometres','Yojana'],rows),
 [('Is a yojana always 12 km?','No. It differs by source, so use the factor given in the text you are reading.'),('Can I use another factor?','Multiply by the value your source gives.')])
rows=[(r,'%.3f g'%(r*0.1215),'%.3f g'%(r*0.1215*8)) for r in (1,8,12,96)]
add('ratti-masha-tola-to-grams-converter','Ratti, masha and tola in grams',
 ['These are traditional Indian units of weight used for gold, silver and gemstones. The page uses 1 ratti = 0.1215 g, 1 masha = 0.972 g (8 ratti) and 1 tola = 11.664 g (12 masha, or 96 ratti). The tola was fixed at 180 troy grains in British India.','Jewellers today usually weigh in grams, so the conversion helps when a price or a gem report uses the older unit. A tola is close to 11.66 g, which is why 10 grams of gold is often described as slightly less than a tola.'],
 tbl('Conversions',['Ratti','Grams','Masha'],[(r,'%.3f g'%(r*0.1215),'%.2f'%(r/8)) for r in (1,8,12,96)]),
 [('How many masha in a tola?','12.'),('Is a tola exactly 10 grams?','No. It is about 11.66 grams.')])
heb=[('Aleph',1),('Bet',2),('Gimel',3),('Dalet',4),('He',5),('Vav',6),('Yod',10),('Kaf',20),('Lamed',30),('Mem',40)]
add('standard-gematria-value-calculator','Standard (mispar hechrechi) gematria values',
 ['Gematria assigns numbers to Hebrew letters. In the standard system the first nine letters take the values 1 to 9, the next nine take 10 to 90 in tens, and the last four take 100, 200, 300 and 400. Words are totalled by adding the value of each letter.','The word chai (life), spelled chet and yod, has a value of 8 + 10 = 18, which is why 18 is a common number in Jewish giving. Gematria is a traditional interpretive practice in Jewish study, and totals are a way of noticing connections, not a scientific measure.'],
 tbl('First letters and their standard values',['Letter','Value'],heb),
 [('Are there other gematria systems?','Yes. Some systems use different values for final letters or reduce values to a single digit.'),('Is gematria predictive?','No. It is an interpretive tradition, not a prediction method.')])
rows=[(ppl,'%d g'%(ppl*30),'%d g'%(ppl*30),'%d g'%(ppl*30),'%d g'%(ppl*30*4)) for ppl in (10,50,100,250,500)]
add('karah-prasad-ratio-calculator','Karah prasad: equal parts and water',
 ['Karah prasad is the sweet offered at the gurdwara. The traditional recipe uses equal weights of whole wheat flour (atta), sugar and ghee, with water in a larger measure, here four times the flour weight. Quantities scale in proportion to the number of people.','The table assumes 30 g of flour per person, as in the page\'s example, so the same weight of sugar and ghee is used. Many sevadars adjust the proportions slightly, so treat the ratio as a starting point and follow the practice of your own gurdwara.'],
 tbl('Quantities at 30 g flour per person',['People','Flour','Sugar','Ghee','Water'],rows),
 [('Why equal parts?','The equal weights are the commonly taught ratio for karah prasad, although some sevadars adjust them.'),('Can I use less ghee?','Check the practice of your gurdwara. The ratio is a guide.')])
rows=[(ppl,'%.1f kg'%(ppl*0.1),'%.1f kg'%(ppl*0.05),'%.1f kg'%(ppl*0.03)) for ppl in (50,100,250,500,1000)]
add('langar-ingredient-calculator','Scaling langar ingredients',
 ['Langar is the community meal served at gurdwaras. Because it is cooked in large batches, quantities scale in direct proportion to the number of people: ingredient quantity = people × amount per person. Planning the per-person amounts first prevents shortages and waste.','The table uses 100 g of flour, 50 g of dal and 30 g of rice or other grain as example amounts. Adjust them to your menu, the appetite of your guests and whether other dishes are served, and keep a small reserve for people who arrive late.'],
 tbl('Example quantities (100 g flour, 50 g dal, 30 g vegetables per person)',['People','Flour','Dal','Vegetables'],rows),
 [('How much reserve should I plan?','Many organisers add about 10%, but it depends on how predictable attendance is.'),('Can I change the per-person amounts?','Yes. Enter the amounts that match your menu.')])
rows=[(ppl,'%.1f kg'%(ppl*0.12),'%.1f kg'%(ppl*0.06),'%.1f L'%(ppl*0.25)) for ppl in (20,50,100,200)]
add('community-meal-budget-calculator','Planning a community meal',
 ['A community meal is easiest to budget when each item is scaled by the number of guests. Quantities grow linearly with people, so doubling the guests doubles every ingredient, while fixed items such as hiring a hall or buying serving equipment do not.','The table uses 120 g of grain, 60 g of pulses and 250 mL of drink per person. Change them to fit your menu, then multiply by local prices to get the budget. Add a margin for people who bring guests.'],
 tbl('Example scale-up',['Guests','Grain','Pulses','Drink'],rows),
 [('Which costs are fixed?','Hall hire, fuel and equipment do not change with guest numbers.'),('How do I allow for no-shows?','Compare past attendance with the number who confirmed and plan close to the real turnout.')])
add('dana-budget-calculator','Splitting a giving budget',
 ['Dana, or generosity, is practised in many ways: food, medicine, learning or support for a monastery or community. A simple plan divides a fixed budget by recipients and by meals or occasions. Per-recipient = budget ÷ recipients, and per-meal = per-recipient ÷ meals.','For a budget of 1,000 shared among five recipients and three meals the figure is 66.67 per recipient per meal. The table shows how the same budget changes with the number of recipients.'],
 tbl('Per recipient and per meal for a budget of 1,000 over 3 meals',['Recipients','Per recipient','Per recipient per meal'],[(r,'%.2f'%(1000/r),'%.2f'%(1000/r/3)) for r in (2,5,10,20,50)]),
 [('Should I fix the number of recipients first?','Yes. The budget per person depends on it.'),('Can I give in kind?','Yes. Food and supplies are a common form of dana.')])
add('tasbih-counter-time-calculator','Counting with a tasbih',
 ['A tasbih has 33 beads in many sets, so three rounds make 99 repetitions, the number used in the traditional after-prayer remembrance of 33, 33 and 33. A set of 99 beads makes one round equal to 99. Total repetitions equal rounds times beads, and time equals rounds times minutes per round.','The table shows totals for common numbers of rounds. Measure one round at your usual pace before planning a longer session.'],
 tbl('33-bead tasbih rounds',['Rounds','Repetitions','Time at 2 min per round'],[(r,r*33,'%d min'%(r*2)) for r in (1,3,5,10,40)]),
 [('Why 33?','The count is part of the traditional remembrance after prayer, three sets of 33 making 99.'),('Can I use a different bead count?','Yes. Enter the number on your own tasbih.')])
rows=[(t,'%.1f days'%(100000/t) if False else math.ceil(100000/t),'%.1f years'%(math.ceil(100000/t)/365)) for t in (108,216,540,1008,3000)]
add('purascharana-mantra-count-calculator','Planning a purascharana',
 ['Purascharana is a traditional set of preparatory practices for a mantra, and its japa component is often given as 100,000 repetitions for each syllable (akshara) of the mantra. Practices differ among lineages and teachers, so the target should come from your own guru or text.','Once you have a target, the number of days is the target divided by the daily count, rounded up. At 108 a day, 100,000 repetitions take 926 days, but at 1,008 a day they take about 100 days. The table shows how much the daily count matters.'],
 tbl('Days for 100,000 repetitions',['Repetitions per day','Days','Years'],rows),
 [('Is 100,000 the same for every mantra?','No. It is multiplied by the number of syllables in the traditional rule, and sources differ.'),('Who decides the target?','Your teacher or the text you follow.')])
add('missed-fasting-days-calculator','Making up missed fasts: qada and fidya',
 ['Muslims make up missed Ramadan fasts later, which is called qada. Someone who is permanently unable to fast, such as for a long illness or old age, may instead give fidya, usually understood as feeding one person in need for each missed day. Scholars differ on the details, so confirm which applies to you.','The page spreads the missed days over the weeks you have and estimates fidya from the per-day amount you enter. For example, six days over four weeks is 1.5 days a week. At ₹250 per day, fidya would be ₹1,500.'],
 tbl('Planning missed days',['Missed days','Weeks available','Days per week','Fidya at ₹250 per day'],[(d,w,'%.2f'%(d/w),'₹%s'%ind(d*250)) for d,w in ((6,4),(10,8),(15,10),(30,20))]),
 [('Qada or fidya?','Qada is making up the fasts. Fidya applies in cases where a person cannot fast, and you should ask a scholar.'),('Is the per-day amount fixed?','No. It depends on local food cost and scholarly opinion.')])
add('qurbani-share-calculator','How shares work in Qurbani',
 ['In the commonly stated rule a sheep or goat is one share, while a cow, buffalo or camel may be shared by up to seven people. Each share must be of the right type and the animal must meet the minimum age, which is often given as one year for a sheep or goat, two years for cattle and five years for a camel. Confirm details with a scholar.','The calculator multiplies animals by shares per animal and, if costs are equal, divides the total cost by the number of people. Seven people sharing one cow costing ₹70,000 each pay ₹10,000.'],
 tbl('Cost per person for a shared cow',['Animal cost (₹)','Shares','Cost per share (₹)'],[(ind(c),7,ind(c/7)) for c in (49000,70000,84000,105000)]),
 [('Can seven people share a sheep?','No. A sheep or goat covers one person under the commonly stated rule.'),('Who decides the details?','Your local scholar or institution.')])
add('church-attendance-calculator','Averaging attendance honestly',
 ['Average attendance is the sum of your counts divided by the number of counts. Choose comparable occasions, such as the same service each week, and avoid mixing in holidays such as Easter and Christmas, because they inflate the average.','With counts of 100, 110, 105 and 115, the average is 107.5. The table shows how adding one large festival count changes the result, which is why a rolling average of ordinary weeks is a better planning number.'],
 tbl('Effect of one festival count',['Counts','Average'],[('100, 110, 105, 115','107.5'),('100, 110, 105, 115, 260','%.1f'%((100+110+105+115+260)/5)),('Ordinary weeks only','107.5')]),
 [('Should I include special services?','Track them separately from ordinary weeks.'),('How many weeks should I average?','Many churches use 8 to 12 ordinary weeks.')])
add('church-growth-rate-calculator','Growth percentage and annualised rate',
 ['Growth is ending minus starting. The annualised rate is (ending ÷ starting)^(12 ÷ months) − 1, which lets you compare a six-month change with a two-year change. A rise from 100 to 125 in 12 months is 25%, and the same rise over 24 months is about 11.8% a year.','Attendance numbers move up and down with the season, so compare the same time of year when you can.'],
 tbl('Annualised growth from 100 to 125',['Months','Annualised rate'],[(m,'%.1f%%'%(((125/100)**(12/m)-1)*100)) for m in (6,12,18,24,36)]),
 [('Why annualise?','To compare changes over different periods on one scale.'),('Is growth always good?','Not by itself. Health, depth and care also matter.')])
add('first-time-visitor-retention-rate-calculator','Visitor retention rate',
 ['The retention rate is returning visitors divided by first-time visitors, as a percentage. If 18 of 60 first-time visitors come back, retention is 30%. Define "return" clearly, such as a second visit within eight weeks.','The table shows retention for different numbers of returning visitors out of 60. Follow-up within a few days is one of the factors that churches often track alongside the rate.'],
 tbl('Retention out of 60 first-time visitors',['Returning visitors','Retention rate'],[(r,'%.0f%%'%(r/60*100)) for r in (6,12,18,24,30)]),
 [('What counts as a return?','Decide a window, for example a second visit within eight weeks, and apply it consistently.'),('Is there a standard good rate?','No. It varies with size, location and how visitors are counted.')])
add('church-small-group-multiplication-rate-calculator','Group multiplication rate',
 ['Multiplication rate is new groups divided by starting groups, as a percentage, and net change is ending minus starting. Starting with 10 groups and ending with 12 is a 20% increase.','If groups also close, the net change is smaller than the number of new groups. The table shows growth for different counts of new groups from a base of 10.'],
 tbl('Growth from 10 starting groups',['New groups','Multiplication rate','Ending groups if none close'],[(n,'%d%%'%(n*10),10+n) for n in (1,2,3,5,10)]),
 [('Should I count groups that closed?','Yes. Use net change to see the real growth.'),('Is there a target rate?','Set one that suits your size and leaders.')])
add('per-capita-giving-calculator','Per-capita giving',
 ['Per-person giving is total giving divided by the average number of active people, and the annual estimate multiplies by the periods in a year. For 12,000 of monthly giving among 100 people it is 120 per person per month and 1,440 a year.','The average hides a wide spread, since a few households often give a large share. Use it to track trends, not to judge any one person.'],
 tbl('Annual per-person giving at different group sizes (12,000 per month)',['Active people','Per person per month','Per person per year'],[(n,'%.0f'%(12000/n),'%.0f'%(144000/n)) for n in (50,100,150,250)]),
 [('Who counts as active?','Decide a rule and keep it the same each year.'),('Does it include one-off gifts?','Only if you choose to. State the choice.')])
add('mission-trip-fundraising-calculator','Planning mission trip fundraising',
 ['The total target is participants times the target per participant, and the remaining amount is the target minus what has been raised. Dividing the remainder by an average gift shows how many donors you still need.','With ten participants targeting 1,500 each and 3,000 already raised, the total is 15,000 and 12,000 remains. At an average gift of 100, you would need 120 more donors.'],
 tbl('Donors needed at different average gifts (12,000 remaining)',['Average gift','Donors needed'],[(g,math.ceil(12000/g)) for g in (50,100,200,500)]),
 [('Should I set a target for each person?','Yes. A per-person target makes the total easy to track.'),('What about spare funds?','Decide in advance how any surplus is used and tell donors.')])
add('missionary-support-raising-calculator','How many donors does a monthly need require',
 ['The support gap is monthly need minus committed support, and the donors needed equal the gap divided by the average monthly gift, rounded up. A 3,000 monthly need with 1,000 committed leaves a 2,000 gap, and at an average gift of 100 that needs 20 donors.','The table shows how much the average gift matters. Because some pledges lapse, many workers aim for a small buffer.'],
 tbl('Donors needed for a 2,000 gap',['Average monthly gift','Donors needed'],[(g,math.ceil(2000/g)) for g in (25,50,100,200,500)]),
 [('Should I plan a buffer?','Many people plan for some gifts to lapse.'),('Does the average gift change over time?','Yes. Update it as pledges come in.')])
add('church-building-campaign-pledge-calculator','Pledges against a building target',
 ['The total pledged is donors times the average pledge, and the remaining target is the target minus the total pledged. A campaign with 100 donors at 2,000 average has 200,000 in commitments.','Not every pledge is paid, so campaigns often compare pledges with cash received. The table shows the remaining amount for a 500,000 target.'],
 tbl('Remaining against a 500,000 target (2,000 average pledge)',['Donors','Total pledged','Remaining'],[(d,n0(d*2000),n0(500000-d*2000)) for d in (50,100,150,200,250)]),
 [('Are pledges guaranteed?','No. Track payments separately.'),('Can a few large gifts change the picture?','Yes. The average can hide a wide range.')])
add('church-planting-launch-budget-calculator','Budgeting a church plant launch',
 ['The launch budget adds venue, staffing, equipment, outreach and a contingency. A contingency of 10% to 15% is a common planning allowance. For example, 20,000 venue, 40,000 staffing, 10,000 equipment and 5,000 outreach come to 75,000 before contingency.','The table adds 10% and 15% contingency to that total, so you can see the effect.'],
 tbl('Contingency on a 75,000 base',['Contingency','Amount','Total budget'],[('0%','0',n0(75000)),('10%',n0(7500),n0(82500)),('15%',n0(11250),n0(86250))]),
 [('Why add a contingency?','Costs rarely come in exactly as planned.'),('Is 10% to 15% a rule?','It is a common planning allowance, not a fixed rule.')])
add('church-sound-seating-capacity-calculator','Estimating seating from floor area',
 ['Seats equal usable area divided by the area per seat. For 900 square feet at 15 square feet per seat the estimate is 60 seats. Pews usually need more space per person than loose chairs, and aisles, the platform and equipment reduce usable area.','Local fire and building codes set the maximum occupancy and exits, so the calculator is a planning tool only.'],
 tbl('Seats for 900 square feet',['Area per seat (sq ft)','Seats'],[(a,int(900//a)) for a in (7,10,12,15,18)]),
 [('Which area per seat should I use?','Use a value from your layout and check your local code.'),('Does the tool include audio channels?','It counts microphones, instruments and playback sources as channels.')])
add('church-parking-lot-space-requirement-calculator','How many parking spaces does a service need',
 ['The number of vehicles is peak attendees divided by the average occupants per vehicle, and the lot area is spaces times area per space. For 180 attendees at 2.5 people per vehicle, that is 72 spaces before a reserve.','A standard stall is about 9 by 18 feet, but with aisles the usable area per space is commonly planned at around 300 to 350 square feet. Local zoning rules often set their own minimum, so check them.'],
 tbl('Spaces for 180 attendees',['People per vehicle','Spaces needed','Area at 325 sq ft per space'],[(o,math.ceil(180/o),n0(math.ceil(180/o)*325)+' sq ft') for o in (2,2.5,3,3.5)]),
 [('Should I add a reserve?','Yes. A small reserve helps on peak days.'),('Does the lot need accessible spaces?','Local accessibility rules apply.')])
add('sunday-school-teacher-child-ratio-calculator','Teachers and ratios',
 ['Teachers needed equal the number of children divided by the target children per teacher, rounded up, plus any reserve. Twenty-four children at 6 to 1 need 4 teaching positions. Younger children need a smaller ratio.','Many child-safe church policies also require two unrelated adults in a room, so the minimum may be higher than the ratio suggests. Follow your own safeguarding policy.'],
 tbl('Teachers for 24 children',['Children per teacher','Teachers needed'],[(r,math.ceil(24/r)) for r in (4,5,6,8,10)]),
 [('Is there one standard ratio?','No. It varies by age and local rules.'),('What about safeguarding?','Follow your safeguarding policy, which may need two adults.')])
add('vbs-supply-budget-calculator','VBS supplies: scaling and fixed costs',
 ['The estimate is participants × days × per-person daily supply cost, plus fixed costs. For 80 participants over 5 days at 4 per person per day, supplies come to 1,600, and with 1,000 of fixed costs the total is 2,600.','The table shows how the budget changes with attendance. Fixed costs such as decorations and shirts do not grow with the number of children.'],
 tbl('Budget for 5 days with 1,000 fixed costs',['Participants','Supplies','Total'],[(p,n0(p*5*4),n0(p*5*4+1000)) for p in (40,60,80,100,120)]),
 [('Which costs are fixed?','Decorations, a banner and equipment are usually fixed.'),('How do I handle late sign-ups?','Plan a small margin.')])
add('christian-school-tuition-scholarship-calculator','Net tuition and monthly payment',
 ['Net tuition is listed tuition minus scholarships or aid, and the monthly payment is net tuition divided by payment months. Twelve thousand of tuition less 3,000 of aid over 9 months is 1,000 a month.','Ask whether the school offers a 9, 10 or 12-month plan, because the number of months changes the monthly figure.'],
 tbl('Monthly payment for 9,000 net tuition',['Payment months','Monthly payment'],[(m,'%.0f'%(9000/m)) for m in (6,9,10,12)]),
 [('Is the aid already deducted?','Enter the aid as a separate figure so the page subtracts it.'),('Are fees included?','Only if you add them.')])
add('seminary-credit-hour-tuition-cost-calculator','Total seminary tuition',
 ['The total is credit hours times the price per credit plus fixed fees. Thirty credits at 600 plus 1,000 of fees equals 19,000. Programmes differ in credit requirements, so check yours.','The table shows the total for typical credit counts at the same price.'],
 tbl('Total at 600 per credit plus 1,000 fees',['Credit hours','Total'],[(c,n0(c*600+1000)) for c in (24,30,48,60,72)]),
 [('Do fees repeat each term?','Check your school. Enter all fees as a total.'),('Is financial aid included?','No. Subtract it separately.')])
add('youth-group-camp-registration-bus-cost-calculator','Camp cost per participant',
 ['Total cost is participants × registration plus buses × bus cost plus fixed costs, and the cost per participant divides by participants. Forty participants at 150, two buses at 1,000 and 500 fixed costs total 8,500, which is 212.50 each.','Bus cost does not grow with every extra child, so adding participants lowers the per-person price until another bus is needed.'],
 tbl('Per participant (150 registration, 1,000 per bus, 500 fixed)',['Participants','Buses','Total','Per participant'],[(p,b,n0(p*150+b*1000+500),'%.2f'%((p*150+b*1000+500)/p)) for p,b in ((20,1),(40,2),(50,2),(60,3))]),
 [('How many buses do I need?','Divide participants by seats per bus and round up.'),('Should I include a deposit?','Add any fixed deposits to the fixed costs.')])
add('worship-service-setlist-timing-calculator','Timing a service',
 ['Total service time is songs plus readings plus sermon plus prayer plus transitions. Four songs of five minutes, a 25-minute sermon and 15 minutes of other items make 60 minutes. Transitions often add more time than people expect.','Plan a few minutes of margin so the service finishes on time.'],
 tbl('Service length for a 25-minute sermon',['Songs','Song minutes','Total with 15 other minutes'],[(s,s*5,s*5+25+15) for s in (3,4,5,6)]),
 [('How long should transitions be?','Time them in rehearsal.'),('Can I trim the setlist?','Remove a song or shorten a reading first.')])
add('sermon-length-word-count-calculator','Words per minute for sermons',
 ['Minutes equal words divided by words per minute, and the word count for a target time is minutes times words per minute. Speaking speeds of about 120 to 160 words per minute are typical, and slower for solemn or translated speech. A 1,800-word sermon at 130 words per minute takes about 13.85 minutes.','Pauses, quotations and stories change the pace, so time a rehearsal and adjust your pace.'],
 tbl('Words for a given length',['Minutes','120 wpm','130 wpm','150 wpm'],[(m,m*120,m*130,m*150) for m in (10,15,20,25,30)]),
 [('What is a typical speaking pace?','About 120 to 160 words per minute.'),('Do I include Scripture readings?','Count them if they are part of your time.')])
add('church-budget-calculator','Church budget: surplus or deficit',
 ['Planned expenses are the sum of the categories you enter, and the surplus or deficit is income minus planned expenses. Income of 120,000 against 105,000 of expenses leaves a 15,000 surplus.','Because giving varies by season, a budget is safer when it uses a conservative income figure and sets aside a reserve. The table shows how the result changes.'],
 tbl('Surplus for 105,000 of expenses',['Income','Surplus or deficit'],[(n0(i),n0(i-105000)) for i in (90000,105000,120000,135000)]),
 [('How big should the reserve be?','Many churches aim for a few months of expenses.'),('What if I run a deficit?','Review the largest categories first.')])
add('faith-giving-tithe-calculator','Tithe percentages at a glance',
 ['The giving per period is income times the selected percentage, and the annual estimate multiplies by the periods per year. At ₹50,000 a month and 10% it is ₹5,000 a month and ₹60,000 a year.','The table compares common percentages. Traditions differ about which percentage is expected and whether to use gross or net income, so use the guidance of your own community.'],
 tbl('Giving at ₹50,000 a month',['Percentage','Per month','Per year'],[('%g%%'%p,'₹'+ind(50000*p/100),'₹'+ind(50000*p/100*12)) for p in (2,5,10,15,20)]),
 [('Gross or net?','It depends on your tradition.'),('Can I choose a different percentage?','Yes. Enter any value.')])
add('grace-giving-percentage-calculator','Giving a proportion of income',
 ['Giving per period equals income times the percentage, and the annual figure multiplies by periods. A 12% rate on 50,000 a month is 6,000 a month. Some traditions emphasise giving in proportion to what one has rather than a fixed number.','The table shows several rates. Choose a rate that you can keep up when income changes.'],
 tbl('Giving at 50,000 a month',['Rate','Per month','Per year'],[('%d%%'%p,n0(50000*p/100),n0(50000*p/100*12)) for p in (3,5,8,12,15)]),
 [('Should the rate change when income changes?','Many people keep a fixed percentage.'),('Is there a recommended percentage?','No. Your tradition may suggest one.')])
add('dasvandh-giving-calculator','Dasvandh at different incomes',
 ['Dasvandh is one tenth of earnings given for the community. A 10% rate on 50,000 a month is 5,000 a month. Where income varies, many families set aside a tenth when money is received.','The table compares incomes at a 10% rate.'],
 tbl('Dasvandh at 10%',['Monthly income','Per month','Per year'],[(n0(i),n0(i/10),n0(i*1.2)) for i in (20000,35000,50000,75000)]),
 [('What is given as dasvandh?','One tenth of earnings.'),('Where can I give?','To a gurdwara, langar or genuine causes.')])
add('gross-net-income-tithe-calculator','Gross or net for tithe: the difference',
 ['Traditions differ on whether to give on gross income (before deductions) or net income (take-home). At 10% on 60,000 gross it is 6,000, and on 48,000 net it is 4,800, a difference of 1,200 a month.','Your community may have a clear teaching. If it does not, choose one approach and apply it consistently.'],
 tbl('Gross versus net at 10%',['Gross','Net','Giving on gross','Giving on net','Difference'],[(n0(g),n0(n_),n0(g/10),n0(n_/10),n0((g-n_)/10)) for g,n_ in ((40000,33000),(60000,48000),(80000,62000))]),
 [('Which is correct?','It depends on your tradition. Ask your leaders.'),('Can I switch?','Yes. Decide and stay consistent.')])
add('pastor-housing-allowance-calculator','Minister housing allowance: the planning figure',
 ['In the United States, a minister\'s housing allowance can be excluded from income tax, but it is generally still subject to self-employment tax. The amount excluded is limited to the lowest of the amount designated in advance, the actual housing costs and the fair rental value. This page applies a planning rate and compares it with your housing cost.','A 30% planning rate on 60,000 with 18,000 of housing costs gives 18,000. Always confirm the figure with a qualified tax professional.'],
 tbl('Planning amount (30% of 60,000 = 18,000 cap)',['Housing cost','Planning amount'],[(n0(c),n0(min(18000,c))) for c in (12000,18000,24000)]),
 [('Does the exclusion cover self-employment tax?','Generally no. Confirm with a tax professional.'),('Is this tax advice?','No. It is a planning estimate.')])
add('clergy-tax-calculator','Illustrative clergy tax base',
 ['The illustrative taxable base is gross income minus housing minus expenses plus other income, and estimated tax is the base times the rate you enter. A 20% rate on a 60,000 base gives 12,000. Tax rules for clergy differ between countries and change from year to year, so this page cannot replace a tax professional.','The table shows the effect of the rate you choose.'],
 tbl('Tax on a 60,000 base',['Rate','Estimated tax'],[('%d%%'%r,n0(60000*r/100)) for r in (10,15,20,25)]),
 [('Which rates should I use?','Use the rates from your tax authority.'),('Is housing always excluded?','Not everywhere. Check local rules.')])
add('biblical-weights-and-measures-converter','Biblical units and modern equivalents',
 ['Biblical weights and measures, such as the shekel, cubit and ephah, were not standardised across periods. Scholars give ranges. This page models a shekel as about 11.4 g and converts by the ratio of base values. Because the values are approximate, cite the source you chose.','A cubit is commonly estimated at 44 to 52 cm, and the table shows rough values for common units.'],
 tbl('Approximate modern values',['Unit','Approximate value'],[('Shekel','about 11.4 g'),('Cubit','about 44 to 52 cm'),('Ephah','about 22 L'),('Hin','about 3.7 L')]),
 [('Why do values vary?','Units changed by period and region, and scholars estimate them.'),('Can I rely on the result?','Treat it as an estimate.')])
add('biblical-currency-converter','Shekel equivalents: reading the result',
 ['The converter multiplies an amount by a reference factor to get a shekel equivalent, then by your entered modern value per shekel. For example, if you assume one shekel equals 30 modern currency units, ten shekels equal 300.','Any such value is a rough estimate. Ancient coins and weights varied, and buying power changed over time, so the result is for illustration.'],
 tbl('Shekels at an assumed 30 units per shekel',['Shekels','Modern estimate'],[(s,s*30) for s in (1,10,30,50,100)]),
 [('What modern value should I use?','Choose one from a source you trust and say which.'),('Is it a market price?','No. It is an assumption you control.')])
add('biblical-chronology-calculator','Approximate years from a starting point',
 ['The page subtracts elapsed years from a starting BCE year to estimate another year. Starting at 4004 BCE, 2,026 years later is about 1979 BCE. Note the BCE and CE boundary: there is no year 0 in the traditional calendar, so crossing from BCE to CE needs care.','Biblical chronology depends on the texts, translations and assumptions that you adopt, and scholars disagree widely. Treat the result as arithmetic, not as a historical claim.'],
 tbl('Examples from 4004 BCE',['Elapsed years','Approximate year'],[(e,'%d BCE'%(4004-e)) if e<4004 else '%d CE'%(e-4003) for e in (500,1000,2026,3000,4004)] and [(e,('%d BCE'%(4004-e)) if e<4004 else ('%d CE'%(e-4003))) for e in (500,1000,2026,3000,4004,4030)]),
 [('Is there a year 0?','No. The calendar goes from 1 BCE to 1 CE.'),('Is 4004 BCE a fact?','It is a historical estimate from one scholar and is not a consensus.')])
add('biblical-genealogy-calculator','Generations and years',
 ['Estimated elapsed years equal the number of generations times the average years per generation. Ten generations at 30 years give 300 years. Genealogies in the Bible and in other records may skip names and do not always list every generation, so any total is an estimate.','The table shows how the choice of average years changes the result.'],
 tbl('Ten generations at different lengths',['Years per generation','Total years'],[(y,y*10) for y in (20,25,30,35,40)]),
 [('Do genealogies list every generation?','Not necessarily. Some names may be skipped.'),('Which length should I choose?','Use the one that suits the source you study.')])
add('bible-reading-plan-calculator','How many chapters a day',
 ['Chapters per day equal total chapters divided by days, and the estimated time multiplies by minutes per chapter. A 1,189-chapter plan over 365 days takes about 3.26 chapters a day, or about 13 minutes at four minutes a chapter.','The table shows common plan lengths.'],
 tbl('Whole-Bible pace',['Days','Chapters per day','Minutes per day at 4 min/chapter'],[(d,'%.2f'%(1189/d),round(1189/d*4)) for d in (90,180,365,730)]),
 [('Does the order matter?','Choose an order that suits you.'),('What if I fall behind?','Spread the missed readings over the next few days.')])
add('bible-reading-plan-calculator-extended','Reading plan pace by chapters',
 ['Units per day equal total units divided by days, and the daily time multiplies by minutes per unit. For example, 100 chapters in 30 days is 3.33 chapters per day. This page lets you use any number of chapters, so it also suits a single book or a set of books.','The table shows several book lengths.'],
 tbl('Chapters per day over 30 days',['Reading','Chapters','Per day'],[('Gospels',89,'%.2f'%(89/30)),('Psalms',150,'%.2f'%(150/30)),('Genesis',50,'%.2f'%(50/30)),('Paul\'s letters',87,'%.2f'%(87/30))]),
 [('How many chapters are in the Gospels?','89 in total across Matthew, Mark, Luke and John.'),('Can I use verses instead?','Enter units that match your plan.')])
add('chronological-bible-reading-plan-calculator','Chronological plans: units per day',
 ['A chronological plan rearranges the text in the order events occurred. Units per day equal total units divided by days. With 300 reading units over 90 days it is 3.33 units a day.','The order of some books is debated, so plans differ. The table shows the pace for common durations.'],
 tbl('Pace for 300 units',['Days','Units per day'],[(d,'%.2f'%(300/d)) for d in (60,90,180,365)]),
 [('Why do chronological plans differ?','Scholars disagree about the order of some books.'),('Is it harder than a normal plan?','It can be, because the text jumps between books.')])
add('mcheyne-bible-reading-plan-calculator','The M\'Cheyne plan: four tracks',
 ['The M\'Cheyne plan, created by the Scottish minister Robert Murray M\'Cheyne in the 1800s, has four readings a day and takes a year to read the New Testament and Psalms twice and the Old Testament once. Daily time equals total daily units times minutes per unit.','Four tracks of three units at four minutes each take about 48 minutes daily. The table shows the effect of different reading speeds.'],
 tbl('Daily time for the plan',['Units per day','Minutes per unit','Daily time'],[(12,m,'%d min'%(12*m)) for m in (2,3,4,5)]),
 [('How many readings a day?','Four, from four different parts of the Bible.'),('Can I use only some tracks?','Yes.')])
add('bible-word-verse-count-calculator','Words, verses and reading time',
 ['Reading minutes equal words divided by words per minute, and verses per day equal verses divided by days. A 31,000-word text at 150 words per minute takes about 207 minutes. The Bible has 31,102 verses, which makes about 85 verses a day over a year.','Silent reading is usually faster than reading aloud, so choose a pace that suits you.'],
 tbl('Verses per day (31,102 verses)',['Days','Verses per day'],[(d,'%.1f'%(31102/d)) for d in (90,180,365)]),
 [('How many words are in the Bible?','The total depends on the translation. English translations have roughly 725,000 to 800,000 words.'),('Is reading aloud slower?','Yes, usually.')])
add('lent-fasting-days-calculator','Why Lent counts forty days',
 ['Lent in the Western churches runs from Ash Wednesday to Holy Saturday. It covers 46 days, but Sundays are not counted as fast days, which leaves 40. The tool counts calendar days and excludes Sundays.','Some Eastern churches begin Great Lent on a different day, so this count is for the Western calendar. The table shows when Lent starts each year.'],
 tbl('Lent start dates',['Year','Ash Wednesday','Holy Saturday','Fast days'],[(y,fd(easter(y)-td(46)),fd(easter(y)-td(1)),40) for y in range(2026,2031)]),
 [('Why exclude Sundays?','Each Sunday celebrates the resurrection, so it is not counted among the penitential days.'),('Do all churches fast the same way?','No. Customs vary widely.')])
add('easter-calculator','How Western Easter is found',
 ['Western Easter is the first Sunday after the ecclesiastical full moon on or after 21 March. The calculation uses an algorithm that gives the date from the year alone. Easter can fall between 22 March and 25 April.','The table shows Easter for the next few years, with the Orthodox date explained on the Orthodox Pascha page.'],
 tbl('Western Easter, 2026 to 2030',['Year','Easter Sunday'],[(y,fd(easter(y))) for y in range(2026,2031)]),
 [('Why does Easter move?','It depends on the moon and a Sunday.'),('Is Orthodox Easter the same?','Often not. It follows the Julian calendar.')])
add('liturgical-calendar-calculator','Key liturgical dates by year',
 ['The page derives dates from Western Easter: Ash Wednesday is 46 days before, Pentecost 49 days after, and Advent begins on the first Sunday on or after 27 November. Because Easter moves, these dates change every year.','The table gathers the main dates for the next five years in one place.'],
 tbl('Key dates, 2026 to 2030',['Year','Ash Wednesday','Easter','Pentecost','Advent'],[(y,fd(easter(y)-td(46)),fd(easter(y)),fd(easter(y)+td(49)),fd(advent(y))) for y in range(2026,2031)]),
 [('Do all churches use these dates?','Western churches do. Others use different calendars.'),('Are the dates public holidays?','Some are, in some countries.')])
add('lectionary-calculator','Which lectionary year is it?',
 ['The tool assigns the liturgical year and maps it to cycle A, B or C, using the conventional sequence 2025 = C, 2026 = A, 2027 = B. A date after Advent begins belongs to the next liturgical year. The cycle is shared by the Roman Catholic and many Protestant lectionaries.','The table shows the cycle in effect from January and the cycle that begins at the following Advent.'],
 tbl('Sunday cycle by year',['Calendar year','From January','From Advent'],[(y,'ABC'[(y-1)%3],'ABC'[y%3]) for y in range(2026,2031)]),
 [('Why does the cycle change at Advent?','The church year begins at Advent.'),('Which Gospel does each cycle follow?','A is Matthew, B is Mark and C is Luke.')])
add('insurance-surrender-value-calculator','What the surrender value depends on',
 ['A life insurance surrender value is what the insurer pays if you end the policy early. It depends on the type of policy, how many years of premium have been paid and any bonuses. IRDAI revised the surrender value rules for traditional policies from 1 October 2024, which in general improved early-exit payouts, so check your policy document for the current terms.','This page estimates the value as eligible premiums times a policy factor plus declared bonuses minus loans and charges. For example, 3,00,000 of eligible premiums at a 30% factor gives 90,000, and with 25,000 of bonuses and a 10,000 loan the illustrative result is 1,05,000. The insurer\'s own statement is the only reliable figure.'],
 tbl('Illustration (₹3,00,000 premiums, ₹25,000 bonus, ₹10,000 loan)',['Policy factor','Result'],[('%d%%'%f,'₹'+ind(300000*f/100+25000-10000)) for f in (30,35,50,70)]),
 [('Is the result an official figure?','No. The insurer\'s statement is.'),('Should I surrender early?','Compare it with other options and read your policy terms first.')])
add('crypto-dca-calculator','Dollar-cost averaging, shown with numbers',
 ['Dollar-cost averaging means investing a fixed amount at regular intervals. When the price is lower you get more units, so the average cost per unit is below the simple average of the prices. It does not guarantee a profit, and prices can fall for a long time.','The table invests 5,000 a month for six months at prices of 100, 80, 90, 70, 85 and 100. You buy %.1f units in total for 30,000, an average cost of %.2f, while the simple average price is %.2f.'%(sum(5000/p for p in (100,80,90,70,85,100)),30000/sum(5000/p for p in (100,80,90,70,85,100)),sum((100,80,90,70,85,100))/6)],
 tbl('Six monthly purchases of 5,000',['Month','Price','Units bought'],[(i+1,p,'%.2f'%(5000/p)) for i,p in enumerate((100,80,90,70,85,100))]),
 [('Does DCA remove risk?','No. It spreads the timing of purchases and does not remove price risk.'),('Is crypto suitable for everyone?','It is very volatile. Only use money you can afford to lose and seek advice if unsure.')])
g=200000-150000
add('crypto-tax-india-calculator','How India taxes virtual digital assets',
 ['In India, income from the transfer of virtual digital assets, which includes cryptocurrency, is taxed at a flat 30% on the gain, with a 4% cess, and only the cost of acquisition can be deducted. Losses cannot be set off against other income or carried forward. A 1% TDS is also deducted on transfers above the thresholds, and it can be credited against the tax.','If you sell for ₹2,00,000 something that cost ₹1,50,000, the gain is ₹50,000 and the tax is ₹15,000, plus cess of ₹600, which is ₹15,600. A 1% TDS of ₹2,000 is credited, leaving ₹13,600. The rules may change, so confirm them on the income tax website or with a professional.'],
 tbl('Illustration: sale ₹2,00,000, cost ₹1,50,000',['Item','Amount (₹)'],[('Gain','50,000'),('Tax at 30%','15,000'),('Cess at 4%','600'),('Total tax','15,600'),('TDS at 1% of sale','2,000'),('Balance payable','13,600')]),
 [('Can losses be set off?','No. Under the current rules crypto losses cannot be set off against other income.'),('Is this tax advice?','No. Confirm the rules and your own figures with a professional.')])
def block(t,paras,table,faqs):
    h='<section class="content fc-batch20" aria-labelledby="fc-b20-title"><h2 id="fc-b20-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
    h+='<h3>More specific questions</h3>'+''.join('<details><summary>%s</summary><p>%s</p></details>'%(html.escape(q),html.escape(a)) for q,a in faqs)
    return S+h+'</section>'+E
pending=0;check='--check' in sys.argv;missing=[]
for slug,(t,paras,table,faqs) in P.items():
    f='calculators/%s.html'%slug
    try:h=open(f,encoding='utf-8').read()
    except FileNotFoundError:missing.append(slug);continue
    b=block(t,paras,table,faqs)
    n=re.sub(re.escape(S)+r'.*?'+re.escape(E),lambda m:b,h,flags=re.S) if S in h else h.replace('</main>',b+'\n</main>',1)
    if n!=h:
        pending+=1
        if not check:open(f,'w',encoding='utf-8').write(n)
if missing:print('missing',missing)
if check:print('pending:',pending);sys.exit(1 if pending else 0)
print('updated',pending,'of',len(P))
