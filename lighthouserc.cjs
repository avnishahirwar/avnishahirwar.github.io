module.exports = {
  ci: {
    collect: {
      // The repository is a static website; serve the checked-out files locally.
      staticDistDir: './',
      url: [
        'http://localhost/',
        'http://localhost/calculators/loan-emi-calculator.html',
        'http://localhost/calculators/salary-calculator.html',
        'http://localhost/calculators/salary-breakup-calculator.html'
      ],
      numberOfRuns: 1,
      settings: {
        // Lighthouse's default mobile emulation is intentional for mobile-first QA.
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo']
      }
    },
    upload: {
      // Keep reports inside the GitHub Actions artifact; do not publish them publicly.
      target: 'filesystem',
      outputDir: './.lighthouseci'
    }
  }
};
