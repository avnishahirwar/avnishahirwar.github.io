import importlib.util
from pathlib import Path
import unittest

MODULE_PATH = Path(__file__).resolve().parents[1] / "scripts" / "update-bank-rates.py"
SPEC = importlib.util.spec_from_file_location("bank_rates_updater", MODULE_PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class OfficialBankTableParserTests(unittest.TestCase):
    def parse(self, html, bank="Test Bank", product="FD"):
        return MODULE.parse_rates(html, bank, product, "https://official.example/rates")

    def test_sbi_page_revision_date_is_distinct_from_rate_effective_date(self):
        text = "Last Updated On : Tuesday, 16-06-2026. Revised Rates for Public w.e.f. 15/12/2025"
        self.assertEqual(MODULE.page_updated_date(text), "16/06/2026")
        self.assertEqual(MODULE.effective_date("Revised Rates for Public w.e.f. 15/12/2025"), "15/12/2025")

    def test_sbi_chooses_revised_public_and_revised_senior_columns(self):
        html = """
        <p>Interest rates in % p.a.</p><table>
          <tr>
            <th>Tenors</th>
            <th>Existing Rates for Public w.e.f. 15/07/2025</th>
            <th>Revised Rates for Public w.e.f. 15/12/2025</th>
            <th>Existing Rates for Senior Citizen w.e.f. 15/07/2025</th>
            <th>Revised Rates for Senior Citizen w.e.f. 15/12/2025</th>
          </tr>
          <tr><td>7 days to 45 days</td><td>3.00</td><td>3.05</td><td>3.50</td><td>3.55</td></tr>
        </table>
        """
        rows = self.parse(html, "State Bank of India")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["general_rate"], 3.05)
        self.assertEqual(rows[0]["senior_rate"], 3.55)
        self.assertEqual(rows[0]["effective_date"], "15/12/2025")

    def test_pnb_skips_bulk_deposit_table_before_retail_table(self):
        html = """
        <p>Domestic Term Deposit interest rates and bulk deposits</p>
        <table>
          <tr><th>Period</th><th>Revised Rates For Public</th><th>Revised Rates for Senior Citizens</th></tr>
          <tr><td>3 crore to less than 5 crore</td><td>6.25</td><td>6.75</td></tr>
        </table>
        <table>
          <tr><th>Sl. No</th><th>Period</th><th>Revised Rates For Public w.e.f. 05.11.2026</th><th>Revised Rates for Senior Citizens w.e.f. 05.11.2026</th><th>Revised Rates for Super Senior Citizens</th></tr>
          <tr><td>1</td><td>7 to 14 Days</td><td>3.00</td><td>3.50</td><td>3.75</td></tr>
        </table>
        """
        rows = self.parse(html, "Punjab National Bank")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["tenure"], "7 to 14 Days")
        self.assertEqual(rows[0]["general_rate"], 3.0)
        self.assertEqual(rows[0]["senior_rate"], 3.5)

    def test_pnb_maps_period_and_revised_rate_columns_without_percent_signs(self):
        html = """
        <p>Domestic Term Deposit interest rates below Rs. 3 crore</p><table>
          <tr><th>Sl. No</th><th>Period</th><th>Revised Rates For Public w.e.f. 05.11.2026</th><th>Revised Rates for Senior Citizens w.e.f. 05.11.2026</th><th>Revised Rates for Super Senior Citizens</th></tr>
          <tr><td>1</td><td>7 to 14 Days</td><td>3.00</td><td>3.50</td><td>3.75</td></tr>
        </table>
        """
        rows = self.parse(html, "Punjab National Bank")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["tenure"], "7 to 14 Days")
        self.assertEqual(rows[0]["general_rate"], 3.0)
        self.assertEqual(rows[0]["senior_rate"], 3.5)
        self.assertEqual(rows[0]["effective_date"], "05.11.2026")

    def test_icici_uses_withdrawable_general_and_senior_columns(self):
        html = """
        <p>Fixed Deposit Interest Rates</p><table>
          <tr><th colspan="2">With premature withdrawal facility</th><th>Tenure</th><th colspan="2">Without premature withdrawal facility</th></tr>
          <tr><th>General citizen</th><th>Senior citizen</th><th>Tenure</th><th>General citizen</th><th>Senior citizen</th></tr>
          <tr><td>6.25%</td><td>6.75%</td><td>1 Year to 389 Days</td><td>6.50%</td><td>6.50%</td></tr>
        </table>
        """
        rows = self.parse(html, "ICICI Bank")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["general_rate"], 6.25)
        self.assertEqual(rows[0]["senior_rate"], 6.75)

    def test_hdfc_accepts_hyphenated_tenure_and_interest_rate_heading(self):
        html = """
        <div>Fixed Deposit interest rates. Applicable from 4th Nov, 2026</div>
        <table>
          <tr><th colspan="3">Less than 3 Crore</th></tr>
          <tr><th>Tenure Bucket</th><th>Interest Rate (per annum)</th><th>Senior Citizen Rates (per annum)</th></tr>
          <tr><td>7 - 14 days</td><td>2.75%</td><td>3.25%</td></tr>
        </table>
        """
        rows = self.parse(html, "HDFC Bank")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["general_rate"], 2.75)
        self.assertEqual(rows[0]["senior_rate"], 3.25)
        self.assertEqual(rows[0]["effective_date"], "4th Nov, 2026")

    def test_icici_headline_maximum_rates_are_not_given_a_fabricated_tenure(self):
        html = """
        <h2>FD interest rates</h2>
        <p>Senior citizens (60+) can enjoy rates up to 7.10% per annum and general citizens can benefit from rates up to 6.50% per annum.</p>
        """
        rows = self.parse(html, "ICICI Bank")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["tenure"], "Maximum published rate (tenure-dependent)")
        self.assertEqual(rows[0]["general_rate"], 6.50)
        self.assertEqual(rows[0]["senior_rate"], 7.10)

    def test_icici_does_not_borrow_senior_maximum_for_general_rate(self):
        html = """
        <h2>FD interest rates</h2>
        <p>General citizens receive 6.50% per annum. Senior citizens can get rates up to 7.10% per annum.</p>
        """
        rows = self.parse(html, "ICICI Bank")
        self.assertEqual(rows, [])

    def test_axis_rd_table_is_mapped_to_rd_product(self):
        html = """
        <p>Recurring Deposit Interest Rates</p><table>
          <tr><th>Recurring Deposit Interest Rates</th><th>General</th><th>Senior Citizen</th></tr>
          <tr><th>Tenure</th><th>General</th><th>Senior Citizen</th></tr>
          <tr><td>6 months</td><td>5.50%</td><td>6.00%</td></tr>
        </table>
        """
        rows = self.parse(html, "Axis Bank", "RD")
        self.assertEqual(rows[0]["product"], "RD")
        self.assertEqual(rows[0]["general_rate"], 5.5)
        self.assertEqual(rows[0]["senior_rate"], 6.0)

    def test_header_mapping_survives_tables_with_more_than_six_tenures(self):
        html = """
        <p>Interest rates in % p.a.</p><table>
          <tr><th>Tenors</th><th>Revised Rates for Public w.e.f. 15/12/2025</th><th>Revised Rates for Senior Citizen w.e.f. 15/12/2025</th></tr>
          <tr><td>7 days</td><td>3.05</td><td>3.55</td></tr>
          <tr><td>14 days</td><td>3.10</td><td>3.60</td></tr>
          <tr><td>30 days</td><td>3.15</td><td>3.65</td></tr>
          <tr><td>45 days</td><td>3.20</td><td>3.70</td></tr>
          <tr><td>60 days</td><td>3.25</td><td>3.75</td></tr>
          <tr><td>90 days</td><td>3.30</td><td>3.80</td></tr>
          <tr><td>120 days</td><td>3.35</td><td>3.85</td></tr>
          <tr><td>180 days</td><td>3.40</td><td>3.90</td></tr>
          <tr><td>1 year</td><td>6.40</td><td>6.90</td></tr>
          <tr><td>2 years</td><td>6.50</td><td>7.00</td></tr>
        </table>
        """
        rows = self.parse(html, "State Bank of India")
        self.assertEqual(len(rows), 10)
        self.assertEqual(rows[-1]["tenure"], "2 years")
        self.assertEqual(rows[-1]["general_rate"], 6.50)
        self.assertEqual(rows[-1]["effective_date"], "15/12/2025")

    def test_savings_rate_sources_parse_balance_based_rates(self):
        cases = [
            ("State Bank of India", "<table><tr><th>Savings Bank</th><th>Interest Rate (w.e.f. 15.06.2025)</th></tr><tr><td>Across all account Balances</td><td>2.50% p.a.</td></tr></table>", 2.50),
            ("ICICI Bank", "<table><tr><th>On Balances (in ₹)</th><th>Rate of Interest (% p.a.)</th></tr><tr><td>Across all account balances</td><td>2.5%</td></tr></table>", 2.50),
            ("HDFC Bank", "<table><tr><th>Savings Account Balance</th><th>Interest Rate p.a</th></tr><tr><td>Across All Account Balances</td><td>2.50%</td></tr></table>", 2.50),
            ("Axis Bank", "<table><tr><th>Balance Slabs</th><th>Applicable Rate of Interest</th></tr><tr><td>Less than ₹2,000 Crores</td><td>2.50%</td></tr><tr><td>₹2,000 Crores and above</td><td>Overnight MIBOR + 1.01%</td></tr></table>", 2.50),
        ]
        for bank, html, expected_rate in cases:
            rows = MODULE.parse_savings_rates(html, bank, "https://official.example/savings")
            self.assertEqual(len(rows), 1, bank)
            self.assertEqual(rows[0]["product"], "Savings")
            self.assertEqual(rows[0]["general_rate"], expected_rate)
            self.assertIsNone(rows[0]["senior_rate"])
        axis_rows = MODULE.parse_savings_rates(cases[-1][1], "Axis Bank", "https://official.example/savings")
        self.assertEqual(axis_rows[0]["tenure"], "Less than ₹2,000 Crores")

    def test_sbi_non_callable_premium_table_is_excluded(self):
        html = """
        <p>Interest rates in % p.a.</p><table>
          <tr><th>Tenors</th><th>Non-Callable Premium</th><th>Revised Rates for Public w.e.f. 15/12/2025</th><th>Revised Rates for Senior Citizen w.e.f. 15/12/2025</th></tr>
          <tr><td>1 year</td><td>0.15% above Card Rate</td><td>6.40</td><td>6.90</td></tr>
        </table>
        """
        rows = self.parse(html, "State Bank of India")
        self.assertEqual(rows, [])

    def test_icici_penalty_table_is_excluded(self):
        html = """
        <p>Fixed Deposit Interest Rates</p><table>
          <tr><th colspan="3">With premature withdrawal facility</th></tr>
          <tr><th>Tenure</th><th>General citizen</th><th>Senior citizen</th><th>Premature withdrawal penalty</th></tr>
          <tr><td>1 Year</td><td>6.25%</td><td>6.75%</td><td>1.00%</td></tr>
        </table>
        """
        rows = self.parse(html, "ICICI Bank")
        self.assertEqual(rows, [])

    def test_ambiguous_table_is_skipped_not_guessed(self):
        html = """
        <table>
          <tr><th>Tenure</th><th>Rate</th><th>Notes</th></tr>
          <tr><td>1 Year</td><td>6.25%</td><td>Indicative</td></tr>
        </table>
        """
        self.assertEqual(self.parse(html), [])

    def test_rbi_parses_policy_and_range_benchmarks_with_source_date(self):
        html = """
        <p>Current Rates</p>
        <p>Policy Repo Rate | : 5.50%</p>
        <p>Base Rate : 8.40% to 10.00%</p>
        <p>MCLR (Overnight) : 7.85% - 8.10%</p>
        <p>Savings Deposit Rate : 2.50%</p>
        <p>Term Deposit Rate &gt; 1 Year : 6.00% - 6.80%</p>
        <p>(As at 1.00pm of November 27, 2026)</p>
        """
        rows = MODULE.parse_rbi(html, "https://www.rbi.org.in/")
        values = {row["label"]: row for row in rows}
        self.assertEqual(values["Policy Repo Rate"]["rate"], "5.50%")
        self.assertEqual(values["Base Rate"]["rate"], "8.40% - 10.00%")
        self.assertEqual(values["MCLR (Overnight)"]["rate"], "7.85% - 8.10%")
        self.assertEqual(values["Savings Deposit Rate"]["rate"], "2.50%")
        self.assertEqual(values["Term Deposit Rate > 1 Year"]["rate"], "6.00% - 6.80%")
        self.assertEqual(values["Policy Repo Rate"]["effective_date"], "November 27, 2026")


if __name__ == "__main__":
    unittest.main()
