from pathlib import Path
from bs4 import BeautifulSoup

routes = {
    'date-time-work': [
        ('age-in-days-calculator.html', 'Age in Days Calculator', 'Convert a birth date or event date into an elapsed-day count on a chosen reference date.'),
        ('age-in-years-months-and-days-calculator.html', 'Age in Years, Months, and Days Calculator', 'Calculate calendar age as years, months and days while accounting for month lengths and leap years.'),
        ('age-difference-calculator.html', 'Age Difference Calculator', 'Compare two dates and calculate the calendar gap in years, months and days.'),
    ],
    'loans-credit': [
        ('interest-per-day-calculator.html', 'Interest Per Day Calculator', 'Estimate daily interest from principal, annual rate and a selected day-count basis.'),
        ('interest-rate-calculator.html', 'Interest Rate Calculator', 'Estimate the rate implied by principal, interest or repayment assumptions.'),
        ('loan-interest-calculator.html', 'Loan Interest Calculator', 'Estimate loan interest and repayment cost from principal, rate and tenure.'),
    ],
    'geometry-construction': [
        ('land-area-bigha-conversion.html', 'Bigha to Square Metres Calculator', 'Convert bigha using a selected regional convention; verify local land records.'),
        ('land-area-calculator.html', 'Land Area Calculator', 'Calculate rectangular plot area and review common land-area units.'),
        ('square-footage-calculator.html', 'Square Footage Calculator', 'Calculate rectangular floor or surface area in square feet and related units.'),
        ('land-unit-converter-calculator.html', 'Land Area Converter (Bigha, Guntha & Cent)', 'Convert land area using local unit conversion factors.'),
    ],
    'savings-investments': [
        ('roi-calculator-return-on-investment.html', 'ROI Calculator - Return on Investment', 'Calculate simple return on investment from cost, proceeds and additional investment.'),
        ('sip-goal-calculator.html', 'SIP Goal Calculator', 'Estimate the periodic contribution needed to reach a target under an assumed return.'),
        ('investment-calculator.html', 'Investment Calculator', 'Project an initial amount plus monthly contributions using an assumed return.'),
        ('property-investment-calculator.html', 'Property Investment Calculator', 'Estimate gross rental yield, annual net cash flow and cash-on-cash return from entered assumptions.'),
    ],
}

def add(path):
    html = path.read_text()
    soup = BeautifulSoup(html, 'html.parser')
    for section_id, cards in routes.items():
        section = soup.find('section', id=section_id)
        if not section:
            raise SystemExit(f'missing section {section_id} in {path}')
        grid = section.find('div', class_='grid')
        if not grid:
            raise SystemExit(f'missing grid {section_id} in {path}')
        existing = {a.get('href') for a in grid.find_all('a', class_='card')}
        for slug, name, desc in cards:
            href = f'/calculators/{slug}'
            if href in existing:
                continue
            a = soup.new_tag('a', attrs={'class':'card','href':href,'data-search':f'{name} {desc}','data-type':'calculator'})
            strong = soup.new_tag('strong'); strong.string = name
            span = soup.new_tag('span'); span.string = desc
            a.append(strong); a.append(span); grid.append(a)
    path.write_text(str(soup))

add(Path('calculator/site-directory.html'))
print('updated calculator/site-directory.html')
