# 📊 StatLab Pro — Real-Time Statistical Testing

**StatLab Pro** is a browser-based statistical hypothesis testing tool that lets you configure a hypothesis, choose from 10+ statistical tests, input data manually or via CSV upload, and instantly get a full statistical report — complete with test results, visualizations, assumption checks, and effect size.

🔗 **Live Demo:** [statlab-pro.netlify.app](https://statlab-pro.netlify.app/)

---

## ✨ Features

### Statistical Tests Supported
- One-Sample t-Test
- Two-Sample t-Test
- Paired t-Test
- Z-Test
- Chi-Square Test
- One-Way ANOVA
- Mann-Whitney U Test
- Wilcoxon Signed-Rank Test
- F-Test (Variance)
- Normality Test (Shapiro-Wilk style)

### Core Functionality
- **Hypothesis Builder** — Define custom Null (H₀) and Alternative (H₁) hypotheses
- **Configurable Parameters** — Significance level (α = 0.01 / 0.05 / 0.10), tail type (two-tailed, left-tailed, right-tailed)
- **Flexible Data Input**
  - Manual entry (comma-separated values)
  - CSV/TXT upload with automatic header detection
  - Smart column suggestions that auto-detect numeric vs. categorical columns and recommend the right mapping for the selected test
  - Built-in sample datasets for each test type (exam scores, drug vs. placebo, before/after treatment, lab groups, survey data, non-normal data)
- **Instant Results Dashboard**
  - Test statistic, p-value, alpha, and degrees of freedom
  - Clear accept/reject verdict on the hypotheses
  - Descriptive statistics summary
  - Assumption checks (e.g. normality, variance homogeneity)
  - Plain-language statistical interpretation
  - Effect size reporting
- **Real-Time Visualizations** — Distribution plot, box plot, Q-Q plot, and confidence interval chart, switchable via tabs
- **Polished UI** — Custom animated background, scroll-reveal animations, and interactive hover effects for a premium feel

---

## 🛠️ Tech Stack

- **HTML5 / CSS3 / Vanilla JavaScript** — no framework, built from scratch
- **[Chart.js](https://www.chartjs.org/)** — for real-time chart rendering
- **[jStat](https://github.com/jstat/jstat)** — for statistical distribution calculations
- **Google Fonts** (Inter, JetBrains Mono)

---

## 📁 Project Structure

```
statlab-pro/
├── index.html      # App structure & layout
├── style.css        # Styling and visual design
├── script.js         # Statistical engine, UI logic, and interactivity
└── bg_premium.png    # Background asset
```

---

## 🚀 Getting Started

Since this is a static site with no build step, you can run it locally with just a browser:

1. Clone the repository
   ```bash
   git clone https://github.com/Devendragirase04/statlab-pro-statistical-testing.git
   cd statlab-pro-statistical-testing
   ```
2. Open `index.html` directly in your browser, **or** serve it locally:
   ```bash
   npx serve .
   ```
3. Start testing! Choose a test, enter your hypothesis and data (or load a sample dataset), and click **Run Statistical Test**.

---

## 💡 Why I Built This

I built StatLab Pro to strengthen my understanding of statistical hypothesis testing by implementing the tests myself rather than just using a library's black-box output. Along the way, this project helped me practice:
- Core inferential statistics (t-tests, ANOVA, chi-square, non-parametric tests)
- Data handling and validation (manual input, CSV parsing, column type detection)
- Data visualization (distribution, Q-Q, box plots)
- Translating statistical results into plain-language interpretations
- Building an interactive, polished front-end from scratch in vanilla JavaScript

---

## 📌 Future Improvements

- Add downloadable PDF/report export of results
- Support for two-way ANOVA and multiple regression
- Backend option for handling larger datasets
- Unit tests for statistical calculations

---

## 📄 License

This project is open source and available for anyone to explore, use, or build upon.
