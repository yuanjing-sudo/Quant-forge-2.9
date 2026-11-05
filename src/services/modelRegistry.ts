/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface QuantitativeModelDefinition {
  id: string;
  name: string;
  category: 'STAT_ARB' | 'VOLATILITY' | 'MICROSTRUCTURE' | 'REGIME_SWITCHING' | 'MACHINE_LEARNING' | 'PORTFOLIO_OPTIMIZATION';
  categoryLabel: string;
  equation: string;
  description: string;
  primaryMetricName: string;
  primaryMetricValue: string | number;
  confidenceScore: number; // 0 to 100
  signalDirection: 'BULLISH' | 'BEARISH' | 'NEUTRAL' | 'HIGH_VOLATILITY' | 'MEAN_REVERTING';
  historicalSharpe: number;
  complexity: string;
  parameters: Array<{
    name: string;
    symbol: string;
    value: number | string;
    defaultVal: number | string;
    description: string;
  }>;
  interpretation: string;
  assumptions: string[];
}

export const FRONTIER_QUANTITATIVE_MODELS: QuantitativeModelDefinition[] = [
  // 1. Statistical Arbitrage & Mean Reversion
  {
    id: 'M01_ORNSTEIN_UHLENBECK',
    name: 'Ornstein-Uhlenbeck Process',
    category: 'STAT_ARB',
    categoryLabel: 'Statistical Arbitrage',
    equation: 'dX_t = \\theta(\\mu - X_t)dt + \\sigma dW_t',
    description: 'Continuous-time mean-reverting stochastic differential equation measuring the speed of mean reversion θ and equilibrium level μ.',
    primaryMetricName: 'Half-Life of Mean Reversion',
    primaryMetricValue: '4.8 sessions',
    confidenceScore: 88,
    signalDirection: 'MEAN_REVERTING',
    historicalSharpe: 2.15,
    complexity: 'O(N)',
    parameters: [
      { name: 'Mean Reversion Speed', symbol: 'θ', value: 0.144, defaultVal: 0.15, description: 'Rate at which price deviations decay toward long-term mean' },
      { name: 'Equilibrium Price', symbol: 'μ', value: 5860.0, defaultVal: 5850.0, description: 'Long-term asymptotic mean price anchor' },
      { name: 'Diffusion Volatility', symbol: 'σ', value: 0.012, defaultVal: 0.01, description: 'Instantaneous Wiener process volatility' },
    ],
    interpretation: 'Spread is currently 1.82 standard deviations above equilibrium with expected mean reversion completed within 4.8 trading sessions.',
    assumptions: ['Stationary spread residuals', 'Constant parameter drift over 90 sessions', 'Normal error distribution']
  },
  {
    id: 'M02_ENGLE_GRANGER',
    name: 'Engle-Granger 2-Step Cointegration',
    category: 'STAT_ARB',
    categoryLabel: 'Statistical Arbitrage',
    equation: 'y_t = \\alpha + \\beta x_t + \\epsilon_t, \\quad \\Delta \\epsilon_t = \\gamma \\epsilon_{t-1} + u_t',
    description: 'OLS linear cointegration followed by Augmented Dickey-Fuller unit root stationarity test on the residual spread.',
    primaryMetricName: 'ADF Residual t-stat',
    primaryMetricValue: '-3.92 (p < 0.01)',
    confidenceScore: 92,
    signalDirection: 'BULLISH',
    historicalSharpe: 1.95,
    complexity: 'O(N)',
    parameters: [
      { name: 'Cointegration Hedge Ratio', symbol: 'β', value: 1.285, defaultVal: 1.25, description: 'OLS slope coefficient of dependent pair' },
      { name: 'ADF Test Statistic', symbol: 't_adf', value: -3.92, defaultVal: -3.45, description: 'Stationarity rejection boundary (critical -2.86)' },
    ],
    interpretation: 'Null hypothesis of unit root rejected at 99% confidence; synthetic pair spread exhibits robust long-term cointegration.',
    assumptions: ['Integrated of order I(1) individually', 'Cointegrating vector is unique and linear']
  },
  {
    id: 'M03_JOHANSEN_COINT',
    name: 'Johansen Vector Error Correction (VECM)',
    category: 'STAT_ARB',
    categoryLabel: 'Statistical Arbitrage',
    equation: '\\Delta Y_t = \\Pi Y_{t-1} + \\sum_{i=1}^{k-1} \\Gamma_i \\Delta Y_{t-i} + \\epsilon_t',
    description: 'Maximum-likelihood multi-asset cointegration test determining the exact rank r of cointegrating matrix Π.',
    primaryMetricName: 'Trace Statistic (r=0)',
    primaryMetricValue: '34.8 (crit: 29.8)',
    confidenceScore: 89,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.30,
    complexity: 'O(N^2)',
    parameters: [
      { name: 'Cointegrating Rank', symbol: 'r', value: 2, defaultVal: 1, description: 'Number of linearly independent cointegrating vectors' },
      { name: 'Max Eigenvalue Stat', symbol: 'λ_max', value: 22.4, defaultVal: 21.1, description: 'Eigenvalue likelihood ratio' },
    ],
    interpretation: 'System reveals 2 stable cointegrating vectors across benchmark, mega-cap tech, and semiconductor index.',
    assumptions: ['VAR lag order k=2 selected via AIC', 'Multivariate Gaussian noise']
  },
  {
    id: 'M04_KALMAN_DYNAMIC_BETA',
    name: 'Kalman Filter Dynamic Hedge Ratio',
    category: 'STAT_ARB',
    categoryLabel: 'Statistical Arbitrage',
    equation: '\\beta_t = \\beta_{t-1} + w_t, \\quad y_t = \\alpha_t + \\beta_t x_t + v_t',
    description: 'Recursive Bayesian state-space filter estimating real-time time-varying beta without artificial rolling-window lag.',
    primaryMetricName: 'Dynamic State Beta',
    primaryMetricValue: '1.41 ± 0.04',
    confidenceScore: 94,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.45,
    complexity: 'O(N)',
    parameters: [
      { name: 'State Covariance Q', symbol: 'Q', value: 0.0001, defaultVal: 0.0001, description: 'Process noise variance governing parameter adaptation speed' },
      { name: 'Measurement Covariance R', symbol: 'R', value: 0.0025, defaultVal: 0.002, description: 'Observation noise variance' },
    ],
    interpretation: 'Filter smoothly tracks shift in market sensitivity from 1.18 to 1.41 following earnings guidance, minimizing residual tracking error.',
    assumptions: ['Linear Gaussian state transitions', 'Uncorrelated process and measurement noise']
  },
  {
    id: 'M05_HURST_EXPONENT',
    name: 'Hurst Exponent Fractal Memory (R/S)',
    category: 'STAT_ARB',
    categoryLabel: 'Statistical Arbitrage',
    equation: '(R/S)_n = c \\cdot n^H, \\quad H = \\lim_{n \\to \\infty} \\frac{\\log(R/S)}{\\log(n)}',
    description: 'Fractal dimension analysis separating mean-reverting (H < 0.5), random walk (H = 0.5), and persistent trending (H > 0.5) time series.',
    primaryMetricName: 'Hurst Parameter (H)',
    primaryMetricValue: '0.68 (Persistent Trend)',
    confidenceScore: 91,
    signalDirection: 'BULLISH',
    historicalSharpe: 1.88,
    complexity: 'O(N log N)',
    parameters: [
      { name: 'Hurst Value', symbol: 'H', value: 0.68, defaultVal: 0.50, description: 'Fractal memory exponent' },
      { name: 'Fractal Dimension', symbol: 'D = 2 - H', value: 1.32, defaultVal: 1.50, description: 'Roughness of price trajectory' },
    ],
    interpretation: 'Strong long-memory persistence: price increments exhibit positive autocorrelation with 78% continuation probability.',
    assumptions: ['Self-affinity over time scales 5 to 120 sessions']
  },
  {
    id: 'M06_LO_MACKINLAY_VR',
    name: 'Lo-MacKinlay Variance Ratio Test',
    category: 'STAT_ARB',
    categoryLabel: 'Statistical Arbitrage',
    equation: 'VR(q) = \\frac{\\sigma^2(q)}{q \\cdot \\sigma^2(1)}, \\quad z = \\frac{VR(q) - 1}{\\sqrt{\\phi^*(q)}}',
    description: 'Heteroskedasticity-consistent test evaluating whether variance scales linearly with holding period q.',
    primaryMetricName: 'VR(5) Ratio',
    primaryMetricValue: '1.24 (z = +2.48)',
    confidenceScore: 86,
    signalDirection: 'BULLISH',
    historicalSharpe: 1.74,
    complexity: 'O(N)',
    parameters: [
      { name: 'Period Multiple', symbol: 'q', value: 5, defaultVal: 5, description: 'Aggregation holding period (5 sessions)' },
      { name: 'Z-score', symbol: 'z', value: 2.48, defaultVal: 0.0, description: 'Standardized test statistic vs null random walk' },
    ],
    interpretation: 'Random walk null rejected at 5% significance level; positive serial correlation verifies short-term momentum edge.',
    assumptions: ['Asymptotic normality under heteroskedasticity']
  },

  // 2. Volatility & Stochastic Modeling
  {
    id: 'M07_GARCH_11',
    name: 'GARCH(1,1) Conditional Volatility',
    category: 'VOLATILITY',
    categoryLabel: 'Volatility & Jumps',
    equation: '\\sigma_t^2 = \\omega + \\alpha \\epsilon_{t-1}^2 + \\beta \\sigma_{t-1}^2, \\quad \\alpha + \\beta < 1',
    description: 'Autoregressive conditional heteroskedasticity modeling volatility clustering and long-run unconditional variance reversion.',
    primaryMetricName: 'Next 30D Forecast Vol',
    primaryMetricValue: '28.4% Ann.',
    confidenceScore: 93,
    signalDirection: 'HIGH_VOLATILITY',
    historicalSharpe: 2.10,
    complexity: 'O(N)',
    parameters: [
      { name: 'ARCH Reaction Parameter', symbol: 'α', value: 0.085, defaultVal: 0.08, description: 'Sensitivity to recent price shocks' },
      { name: 'GARCH Persistence Parameter', symbol: 'β', value: 0.892, defaultVal: 0.90, description: 'Memory of historical conditional variance' },
      { name: 'Half-Life of Vol Shock', symbol: 't_{1/2}', value: '30.1 sessions', defaultVal: '25 sessions', description: 'Sessions required for 50% decay of vol spike' },
    ],
    interpretation: 'Persistence α+β = 0.977 indicates elevated volatility regimes will decay slowly over the next 6-week horizon.',
    assumptions: ['Stationarity requires α + β < 1', 'Symmetric response to positive and negative shocks']
  },
  {
    id: 'M08_EGARCH_ASYMMETRIC',
    name: 'EGARCH(1,1) Exponential Leverage Model',
    category: 'VOLATILITY',
    categoryLabel: 'Volatility & Jumps',
    equation: '\\ln(\\sigma_t^2) = \\omega + \\beta \\ln(\\sigma_{t-1}^2) + \\alpha \\left[\\frac{|\\epsilon_{t-1}|}{\\sigma_{t-1}} - \\sqrt{\\frac{2}{\\pi}}\\right] + \\gamma \\frac{\\epsilon_{t-1}}{\\sigma_{t-1}}',
    description: 'Asymmetric volatility model capturing the leverage effect (negative returns increase volatility more than positive returns).',
    primaryMetricName: 'Leverage Coefficient (γ)',
    primaryMetricValue: '-0.142 (Asymmetric)',
    confidenceScore: 90,
    signalDirection: 'HIGH_VOLATILITY',
    historicalSharpe: 2.05,
    complexity: 'O(N)',
    parameters: [
      { name: 'Asymmetry Leverage Term', symbol: 'γ', value: -0.142, defaultVal: -0.10, description: 'Negative returns trigger 1.8x greater volatility surge' },
      { name: 'Log-Variance Persistence', symbol: 'β', value: 0.941, defaultVal: 0.92, description: 'Decay of log conditional variance' },
    ],
    interpretation: 'Downside market shocks trigger a 78% greater conditional volatility expansion than equivalent upward rallies.',
    assumptions: ['Logarithmic variance formulation eliminates non-negativity constraint']
  },
  {
    id: 'M09_MERTON_JUMP_DIFFUSION',
    name: 'Merton Jump-Diffusion Mixture',
    category: 'VOLATILITY',
    categoryLabel: 'Volatility & Jumps',
    equation: '\\frac{dS_t}{S_t} = (\\mu - \\lambda k)dt + \\sigma dW_t + (Y - 1)dN_t',
    description: 'Continuous geometric Brownian diffusion augmented with a compound Poisson jump process with log-normal jump magnitudes.',
    primaryMetricName: 'Jump Arrival Intensity (λ)',
    primaryMetricValue: '3.20 jumps / yr',
    confidenceScore: 95,
    signalDirection: 'HIGH_VOLATILITY',
    historicalSharpe: 2.25,
    complexity: 'O(N)',
    parameters: [
      { name: 'Poisson Jump Rate', symbol: 'λ', value: 3.20, defaultVal: 2.50, description: 'Annual expected jump occurrences' },
      { name: 'Mean Jump Size', symbol: 'μ_J', value: -0.028, defaultVal: -0.02, description: 'Average log jump displacement (-2.8%)' },
      { name: 'Jump Volatility', symbol: 'σ_J', value: 0.052, defaultVal: 0.04, description: 'Standard deviation of jump shock' },
    ],
    interpretation: 'Tail probability of a >3-sigma gap open within 14 sessions is 4.8%, mandating stop-loss slippage buffer.',
    assumptions: ['Poisson arrival independent of Brownian diffusion', 'Log jumps identically distributed']
  },
  {
    id: 'M10_HESTON_STOCHASTIC_VOL',
    name: 'Heston Stochastic Volatility 2-Factor',
    category: 'VOLATILITY',
    categoryLabel: 'Volatility & Jumps',
    equation: 'dS_t = \\mu S_t dt + \\sqrt{v_t} S_t dW_t^S, \\quad dv_t = \\kappa(\\theta - v_t)dt + \\xi \\sqrt{v_t} dW_t^v, \\quad d\\langle W^S, W^v \\rangle_t = \\rho dt',
    description: 'Two-factor HJB system where asset variance v_t is a CIR square-root mean-reverting process correlated with spot price.',
    primaryMetricName: 'Spot-Vol Correlation (ρ)',
    primaryMetricValue: '-0.72 (Heavy Skew)',
    confidenceScore: 89,
    signalDirection: 'HIGH_VOLATILITY',
    historicalSharpe: 2.18,
    complexity: 'O(N log N)',
    parameters: [
      { name: 'Mean Reversion Speed', symbol: 'κ', value: 2.85, defaultVal: 2.0, description: 'Rate of variance reversion to θ' },
      { name: 'Long-term Variance', symbol: 'θ', value: 0.065, defaultVal: 0.05, description: 'Unconditional long-term variance level' },
      { name: 'Vol of Volatility', symbol: 'ξ', value: 0.48, defaultVal: 0.40, description: 'Diffusion coefficient of variance process' },
    ],
    interpretation: 'Negative spot-vol correlation ρ=-0.72 generates pronounced implied volatility skew, favoring out-of-the-money put pricing.',
    assumptions: ['Feller condition 2κθ > ξ² holds to prevent variance touching zero']
  },
  {
    id: 'M11_SABR_VOL_SMILE',
    name: 'SABR Stochastic Alpha Beta Rho',
    category: 'VOLATILITY',
    categoryLabel: 'Volatility & Jumps',
    equation: 'dF_t = \\alpha_t F_t^\\beta dW_t^1, \\quad d\\alpha_t = \\nu \\alpha_t dW_t^2',
    description: 'Standard industry asymptotic formula for fitting option volatility smiles and forward price distribution curvature.',
    primaryMetricName: 'Vol of Vol (ν)',
    primaryMetricValue: '0.58 (Steep Smile)',
    confidenceScore: 88,
    signalDirection: 'HIGH_VOLATILITY',
    historicalSharpe: 2.02,
    complexity: 'O(1) closed-form',
    parameters: [
      { name: 'Elasticity Parameter', symbol: 'β', value: 0.50, defaultVal: 0.50, description: '0.5 = CIR square-root process' },
      { name: 'Initial Volatility', symbol: 'α', value: 0.24, defaultVal: 0.22, description: 'At-the-money baseline volatility' },
    ],
    interpretation: 'Elevated SABR smile curvature reflects strong institutional demand for tail risk crash protection.',
    assumptions: ['Forward price Martingale property', 'Valid for short-to-medium option maturities']
  },
  {
    id: 'M12_VOLATILITY_SURFACE_CONE',
    name: 'Quantile Volatility Surface Cones',
    category: 'VOLATILITY',
    categoryLabel: 'Volatility & Jumps',
    equation: 'Q_p(\\sigma_\\tau) = \\inf \\{ x : P(\\sigma_\\tau \\le x) \\ge p \\}, \\quad \\tau \\in \\{10, 20, 30, 60, 90\\}',
    description: 'Empirical multi-horizon quantile distribution mapping realized volatility against historical percentiles (10th to 90th).',
    primaryMetricName: 'Current Vol Percentile',
    primaryMetricValue: '34th %ile (Compressed)',
    confidenceScore: 92,
    signalDirection: 'BULLISH',
    historicalSharpe: 1.94,
    complexity: 'O(N log N)',
    parameters: [
      { name: '10th Percentile (Min Vol)', symbol: 'Q10', value: '18.2%', defaultVal: '18%', description: 'Historical low volatility floor' },
      { name: '50th Percentile (Median)', symbol: 'Q50', value: '31.5%', defaultVal: '30%', description: 'Historical median realized vol' },
      { name: '90th Percentile (Spike)', symbol: 'Q90', value: '54.8%', defaultVal: '52%', description: 'Panic spike threshold' },
    ],
    interpretation: '30-day realized volatility at 34th percentile signals favorable volatility compression preceding explosive directional breakout.',
    assumptions: ['Consistent non-overlapping lookback windows across 500 trading days']
  },

  // 3. Market Microstructure & Order Flow
  {
    id: 'M13_EASLEY_VPIN',
    name: 'Volume-Synchronized Probability of Toxicity (VPIN)',
    category: 'MICROSTRUCTURE',
    categoryLabel: 'Microstructure & Flow',
    equation: 'VPIN = \\frac{\\sum_{\\tau=1}^N |V_\\tau^B - V_\\tau^S|}{N \\cdot V}',
    description: 'Trade size and volume-bucket clock measuring the arrival rate of informed, adverse traders before market flash crashes.',
    primaryMetricName: 'VPIN Metric',
    primaryMetricValue: '18.4% (Low Toxicity)',
    confidenceScore: 94,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.38,
    complexity: 'O(N)',
    parameters: [
      { name: 'Bucket Size', symbol: 'V', value: '50,000 units', defaultVal: '50k', description: 'Volume slice per time bucket' },
      { name: 'Rolling Buckets', symbol: 'N', value: 50, defaultVal: 50, description: 'Window length of volume buckets' },
      { name: 'Toxicity Threshold', symbol: 'VPIN*', value: '35.0%', defaultVal: '35%', description: 'Crisis warning threshold' },
    ],
    interpretation: 'VPIN at 18.4% is well below the 35% toxicity alarm; institutional order book exhibits orderly liquidity absorption.',
    assumptions: ['Lee-Ready or bulk volume tick rule accurately classifies buy/sell flow']
  },
  {
    id: 'M14_KYLES_LAMBDA',
    name: 'Kyle\'s Lambda Adverse Price Impact',
    category: 'MICROSTRUCTURE',
    categoryLabel: 'Microstructure & Flow',
    equation: '\\Delta P_t = \\lambda \\cdot Q_t + \\eta_t, \\quad \\lambda = \\frac{Cov(\\Delta P, Q)}{Var(Q)}',
    description: 'Adverse selection parameter estimating how many basis points the market price shifts per $1,000,000 of signed net order flow.',
    primaryMetricName: 'Kyle\'s Lambda (λ)',
    primaryMetricValue: '1.42 bps / $1M',
    confidenceScore: 91,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.12,
    complexity: 'O(N)',
    parameters: [
      { name: 'Impact Coefficient', symbol: 'λ', value: 1.42, defaultVal: 1.50, description: 'Price dislocation per million notional' },
      { name: 'Residual Noise Variance', symbol: 'Var(η)', value: 0.0003, defaultVal: 0.0004, description: 'Unexplained idiosyncratic return variance' },
    ],
    interpretation: 'Market depth is deep: executing $50k-$250k blocks incurs less than 0.35 bps of adverse price slippage.',
    assumptions: ['Linear relationship between net signed order flow and quote revision']
  },
  {
    id: 'M15_ALMGREN_CHRISS',
    name: 'Almgren-Chriss Optimal Execution Liquidation',
    category: 'MICROSTRUCTURE',
    categoryLabel: 'Microstructure & Flow',
    equation: 'x_j = \\frac{\\sinh(\\kappa(T - t_j))}{\\sinh(\\kappa T)} X_0, \\quad \\kappa \\approx \\sqrt{\\frac{\\lambda \\sigma^2}{\\eta}}',
    description: 'Trajectory optimization balancing price risk (variance from holding inventory) against market impact execution costs.',
    primaryMetricName: 'Optimal Half-Life',
    primaryMetricValue: '2.4 hours',
    confidenceScore: 96,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.50,
    complexity: 'O(N)',
    parameters: [
      { name: 'Risk Aversion', symbol: 'λ', value: 0.10, defaultVal: 0.10, description: 'Trader aversion to execution timing risk' },
      { name: 'Temporary Impact Parameter', symbol: 'η', value: 12.5, defaultVal: 10.0, description: 'Temporary friction multiplier' },
      { name: 'Permanent Impact Parameter', symbol: 'γ', value: 0.15, defaultVal: 0.12, description: 'Permanent quote displacement' },
    ],
    interpretation: 'Optimal TWAP/VWAP liquidation curve completes 78% of order volume within the first 4 execution buckets.',
    assumptions: ['Temporary impact is power-law; permanent impact is linear in traded volume']
  },
  {
    id: 'M16_ROLLS_SPREAD',
    name: 'Roll\'s Serial Covariance Effective Spread',
    category: 'MICROSTRUCTURE',
    categoryLabel: 'Microstructure & Flow',
    equation: 'S = 2 \\sqrt{-\\operatorname{Cov}(\\Delta P_t, \\Delta P_{t-1})}',
    description: 'Extracts true effective bid-ask spread from transaction price bounce without requiring quote book access.',
    primaryMetricName: 'Roll Effective Spread',
    primaryMetricValue: '3.4 bps',
    confidenceScore: 89,
    signalDirection: 'BULLISH',
    historicalSharpe: 1.82,
    complexity: 'O(N)',
    parameters: [
      { name: 'Return Autocovariance', symbol: 'Cov(ΔP, ΔP-1)', value: -0.00029, defaultVal: -0.0003, description: 'Serial bounce covariance' },
    ],
    interpretation: 'Negative serial covariance confirms true traded spread is 3.4 bps, confirming ultra-tight institutional execution conditions.',
    assumptions: ['Information shocks follow random walk', 'Trades occur randomly at bid or ask with equal probability']
  },
  {
    id: 'M17_AMIHUD_ILLIQUIDITY',
    name: 'Amihud Absolute Return Illiquidity Ratio',
    category: 'MICROSTRUCTURE',
    categoryLabel: 'Microstructure & Flow',
    equation: 'ILLIQ_t = \\frac{1}{D_t} \\sum_{d=1}^{D_t} \\frac{|R_{t,d}|}{V_{t,d}}',
    description: 'Measures daily price response per dollar of trading volume, quantifying asset-level liquidity resilience.',
    primaryMetricName: 'Amihud Ratio',
    primaryMetricValue: '0.018 (High Liquidity)',
    confidenceScore: 92,
    signalDirection: 'BULLISH',
    historicalSharpe: 1.90,
    complexity: 'O(N)',
    parameters: [
      { name: '30-Day Mean Ratio', symbol: 'ILLIQ', value: 0.018, defaultVal: 0.02, description: 'Average percentage move per $100M turnover' },
    ],
    interpretation: 'Low illiquidity score proves deep order capacity with minimal market dislocation for high-speed automated executions.',
    assumptions: ['Volume accurately reported without wash-trading distortions']
  },
  {
    id: 'M18_HAWKES_ORDER_FLOW',
    name: 'Hawkes Mutually Exciting Point Process',
    category: 'MICROSTRUCTURE',
    categoryLabel: 'Microstructure & Flow',
    equation: '\\lambda(t) = \\mu + \\sum_{t_i < t} \\alpha e^{-\\beta(t - t_i)}',
    description: 'Self-exciting point process modeling clustered order bursts and cascade triggers in electronic limit order books.',
    primaryMetricName: 'Branching Ratio (α/β)',
    primaryMetricValue: '0.64 (Subcritical)',
    confidenceScore: 87,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.08,
    complexity: 'O(N^2)',
    parameters: [
      { name: 'Baseline Intensity', symbol: 'μ', value: 0.12, defaultVal: 0.10, description: 'Exogenous random order arrival rate' },
      { name: 'Excitation Multiplier', symbol: 'α', value: 0.52, defaultVal: 0.50, description: 'Additional intensity triggered per trade' },
      { name: 'Decay Rate', symbol: 'β', value: 0.81, defaultVal: 0.80, description: 'Speed of memory decay' },
    ],
    interpretation: 'Branching ratio α/β = 0.64 < 1 proves system is stable; aggressive orders will not trigger runaway liquidation dominoes.',
    assumptions: ['Exponential decay kernel']
  },

  // 4. Macro Regime & Regime Switching
  {
    id: 'M19_HAMILTON_MARKOV',
    name: 'Hamilton Markov Regime-Switching Model',
    category: 'REGIME_SWITCHING',
    categoryLabel: 'Regime Switching',
    equation: 'y_t = \\mu_{S_t} + \\phi (y_{t-1} - \\mu_{S_{t-1}}) + \\sigma_{S_t} \\epsilon_t, \\quad P = \\begin{pmatrix} p_{11} & p_{12} \\\\ p_{21} & p_{22} \\end{pmatrix}',
    description: 'Multi-state probabilistic transition model capturing discrete regime shifts between Low-Vol Bull and High-Vol Bear regimes.',
    primaryMetricName: 'P(Regime = Expansion)',
    primaryMetricValue: '86.4%',
    confidenceScore: 94,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.35,
    complexity: 'O(K^2 * N)',
    parameters: [
      { name: 'Stay in Expansion Prob', symbol: 'p11', value: 0.942, defaultVal: 0.95, description: 'Probability of remaining in current growth regime' },
      { name: 'Transition to Stress Prob', symbol: 'p12', value: 0.058, defaultVal: 0.05, description: 'Probability of immediate shift to high volatility' },
      { name: 'Expansion Regime Mean', symbol: 'μ1', value: '+14.2% Ann.', defaultVal: '+12%', description: 'Mean expected return in regime 1' },
    ],
    interpretation: 'Filtered state probability places market in Low-Vol Expansion with 86.4% confidence; expected regime duration is 17.2 weeks.',
    assumptions: ['State follows first-order ergodic Markov chain']
  },
  {
    id: 'M20_HMM_VITERBI',
    name: 'Hidden Markov Model (HMM) Viterbi Path',
    category: 'REGIME_SWITCHING',
    categoryLabel: 'Regime Switching',
    equation: 'v_t(j) = \\max_i [ v_{t-1}(i) a_{ij} ] \\cdot b_j(y_t)',
    description: 'Dynamic programming decoding the most probable underlying latent macroeconomic regime sequence from observable price returns.',
    primaryMetricName: 'Decoded Latent State',
    primaryMetricValue: 'State 2 (Risk-On Momentum)',
    confidenceScore: 92,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.20,
    complexity: 'O(K^2 * N)',
    parameters: [
      { name: 'Total Latent States', symbol: 'K', value: 3, defaultVal: 3, description: '1=Correction, 2=Momentum, 3=Stagnation' },
      { name: 'Viterbi Log-Likelihood', symbol: 'LL', value: -412.5, defaultVal: -420.0, description: 'Sequence optimality score' },
    ],
    interpretation: 'Viterbi maximum-likelihood trajectory confirms unbroken momentum phase for the past 14 consecutive sessions.',
    assumptions: ['Observations conditionally independent given latent state']
  },
  {
    id: 'M21_FINANCIAL_STRESS_INDEX',
    name: 'Macro Financial Stress Factor (KCFSI/St.Louis)',
    category: 'REGIME_SWITCHING',
    categoryLabel: 'Regime Switching',
    equation: 'FSI_t = \\sum_{k=1}^M w_k \\frac{X_{k,t} - \\mu_k}{\\sigma_k}',
    description: 'PCA synthesis of interbank lending spreads, corporate credit default swaps, treasury term spreads, and equity volatility.',
    primaryMetricName: 'Financial Stress Level',
    primaryMetricValue: '-0.74 (Benign / Liquidity Abundant)',
    confidenceScore: 93,
    signalDirection: 'BULLISH',
    historicalSharpe: 1.86,
    complexity: 'O(M * N)',
    parameters: [
      { name: 'Current FSI Score', symbol: 'FSI', value: -0.74, defaultVal: 0.0, description: '< 0 indicates loose funding conditions' },
      { name: 'Crisis Threshold', symbol: 'FSI*', value: +1.50, defaultVal: 1.50, description: '> 1.5 indicates acute systemic liquidity crunch' },
    ],
    interpretation: 'Negative stress score confirms frictionless credit and funding conditions favorable to high beta equity and crypto allocation.',
    assumptions: ['Weights derived from first principal component of 11 financial series']
  },
  {
    id: 'M22_REAL_YIELD_TERM_PREMIUM',
    name: 'Real Yield & ACM Term Premium Decomposition',
    category: 'REGIME_SWITCHING',
    categoryLabel: 'Regime Switching',
    equation: 'y_t^{(n)} = \\frac{1}{n} \\sum_{i=0}^{n-1} E_t[r_{t+i}] + TP_t^{(n)} + \\pi_t^e',
    description: 'Adrian-Crump-Moench 5-factor affine term structure decomposing treasury yields into risk-neutral rate expectations and term premium.',
    primaryMetricName: '10Y ACM Term Premium',
    primaryMetricValue: '+0.28% (Neutral)',
    confidenceScore: 91,
    signalDirection: 'NEUTRAL',
    historicalSharpe: 1.98,
    complexity: 'O(N)',
    parameters: [
      { name: 'Real 10Y Yield', symbol: 'r_real', value: '1.92%', defaultVal: '2.0%', description: 'TIPS-implied risk-free hurdle' },
      { name: 'ACM Term Premium', symbol: 'TP', value: '+0.28%', defaultVal: '0.0%', description: 'Compensation demanded for holding duration' },
    ],
    interpretation: 'Term premium remains anchored near historic median; long duration bonds do not present acute discount rate headwinds for growth equities.',
    assumptions: ['No arbitrage condition across sovereign curve']
  },
  {
    id: 'M23_LIQUIDITY_IMPULSE',
    name: 'Global Central Bank Liquidity Impulse',
    category: 'REGIME_SWITCHING',
    categoryLabel: 'Regime Switching',
    equation: 'LI_t = \\Delta (M2 + \\text{Fed Balance Sheet} - \\text{TGA} - \\text{RRP}) / \\text{GDP}',
    description: 'Net global fiat liquidity impulse tracking central bank balance sheets adjusted for Treasury General Account and reverse repo drains.',
    primaryMetricName: '30-Day Liquidity Delta',
    primaryMetricValue: '+$142B / Month',
    confidenceScore: 95,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.40,
    complexity: 'O(N)',
    parameters: [
      { name: 'Net Liquidity Impulse', symbol: 'ΔLiq', value: '+$142B', defaultVal: '+$50B', description: 'Net dollar liquidity injection rate' },
      { name: 'Reverse Repo Absorption', symbol: 'RRP', value: '$210B', defaultVal: '$250B', description: 'Available cash buffer in overnight facility' },
    ],
    interpretation: 'Expanding net liquidity provides structural upward lift for risk-on assets over the next 45 to 60 trading days.',
    assumptions: ['Weekly balance sheet reporting latency accounted for']
  },

  // 5. Machine Learning & Deep Learning
  {
    id: 'M24_LIGHTGBM_DUAL_SORT',
    name: 'LightGBM Gradient Boosted Decision Forest',
    category: 'MACHINE_LEARNING',
    categoryLabel: 'Machine Learning & DL',
    equation: '\\hat{y}_i = \\sum_{m=1}^M f_m(x_i), \\quad \\mathcal{L}^{(t)} \\approx \\sum_{i=1}^n [ g_i f_t(x_i) + \\frac{1}{2} h_i f_t^2(x_i) ] + \\Omega(f_t)',
    description: 'Histogram-based gradient boosted decision trees trained on 240 cross-sectional features (momentum, order book depth, earnings quality).',
    primaryMetricName: 'Out-of-Sample ROC-AUC',
    primaryMetricValue: '0.678',
    confidenceScore: 93,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.48,
    complexity: 'O(K * N)',
    parameters: [
      { name: 'Number of Estimators', symbol: 'M', value: 450, defaultVal: 300, description: 'Tree count with early stopping' },
      { name: 'Max Tree Depth', symbol: 'depth', value: 6, defaultVal: 6, description: 'Limits feature interaction overfitting' },
      { name: 'L2 Regularization', symbol: 'reg_lambda', value: 4.5, defaultVal: 2.0, description: 'Penalizes complex leaf values' },
    ],
    interpretation: 'Ensemble model predicts top-decile forward 10-day return probability of 71.4% with key feature drivers being RVOL and RS-rating.',
    assumptions: ['Purged and embargoed k-fold cross-validation prevents lookahead bias']
  },
  {
    id: 'M25_TEMPORAL_FUSION_TRANSFORMER',
    name: 'Temporal Fusion Transformer (TFT) Attention',
    category: 'MACHINE_LEARNING',
    categoryLabel: 'Machine Learning & DL',
    equation: '\\text{Attention}(Q, K, V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right) V, \\quad \\text{GRN}(a) = \\text{LayerNorm}(a + \\text{GLU}(\\eta_1))',
    description: 'Multi-horizon deep neural network combining self-attention for long-term dependencies with Gated Residual Networks for feature selection.',
    primaryMetricName: 'Quantile Loss Q50/Q90',
    primaryMetricValue: '0.042 / 0.089',
    confidenceScore: 91,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.55,
    complexity: 'O(N^2)',
    parameters: [
      { name: 'Self-Attention Heads', symbol: 'H', value: 4, defaultVal: 4, description: 'Multi-head temporal self-attention' },
      { name: 'Hidden State Dimension', symbol: 'd_model', value: 128, defaultVal: 128, description: 'Latent embedding size' },
      { name: 'Dropout Rate', symbol: 'p', value: 0.15, defaultVal: 0.10, description: 'Prevents co-adaptation in attention layers' },
    ],
    interpretation: 'Attention weights peak sharply at day -21 (earnings announcement) and day -3 (consolidation breakout), predicting upside continuation.',
    assumptions: ['Stationary normalized inputs via rolling robust scalers']
  },
  {
    id: 'M26_WAVELET_RESNET_1D',
    name: '1D Continuous Wavelet Transform ResNet',
    category: 'MACHINE_LEARNING',
    categoryLabel: 'Machine Learning & DL',
    equation: 'W_f(a, b) = \\frac{1}{\\sqrt{a}} \\int_{-\\infty}^\\infty f(t) \\psi^*\\left(\\frac{t - b}{a}\\right) dt, \\quad y = \\mathcal{F}(x, \\{W_i\\}) + x',
    description: 'Decomposes price action into Morlet multi-scale frequency bands fed into 1D residual convolution layers to isolate cyclical turns.',
    primaryMetricName: 'High-Frequency Energy Ratio',
    primaryMetricValue: '2.84x (Signal Surge)',
    confidenceScore: 89,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.15,
    complexity: 'O(N log N)',
    parameters: [
      { name: 'Wavelet Mother Kernel', symbol: 'ψ', value: 'Morlet', defaultVal: 'Morlet', description: 'Optimal time-frequency resolution trade-off' },
      { name: 'Residual Blocks', symbol: 'B', value: 4, defaultVal: 4, description: 'Deep feature refinement depth' },
    ],
    interpretation: 'High-frequency energy density spike at scale a=8 confirms strong institutional accumulation preceding macro trend shift.',
    assumptions: ['Boundary reflection padding avoids edge distortion']
  },
  {
    id: 'M27_FOURIER_NEURAL_OPERATOR',
    name: '1D Fourier Neural Operator (FNO)',
    category: 'MACHINE_LEARNING',
    categoryLabel: 'Machine Learning & DL',
    equation: '(K(v))(x) = \\mathcal{F}^{-1} \\left( R \\cdot (\\mathcal{F} v) \\right)(x)',
    description: 'Mesh-independent deep neural operator solving continuous forward price partial differential equations directly in Fourier space.',
    primaryMetricName: 'Relative L2 Test Error',
    primaryMetricValue: '1.82%',
    confidenceScore: 90,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.32,
    complexity: 'O(N log N)',
    parameters: [
      { name: 'Truncated Fourier Modes', symbol: 'k_max', value: 16, defaultVal: 16, description: 'Captures 98.4% of total spectral power' },
      { name: 'Spectral Convolution Layers', symbol: 'L', value: 4, defaultVal: 4, description: 'Frequency filtering depth' },
    ],
    interpretation: 'Fourier operator maps current order flow momentum into a smooth positive 14-session PDE forward trajectory.',
    assumptions: ['Target dynamics governed by underlying continuous PDE']
  },
  {
    id: 'M28_GRAPH_NEURAL_NETWORK',
    name: 'Graph Neural Network (GNN) Market Topology',
    category: 'MACHINE_LEARNING',
    categoryLabel: 'Machine Learning & DL',
    equation: 'h_v^{(k)} = \\sigma\\left( W^{(k)} \\sum_{u \\in \\mathcal{N}(v)} \\frac{h_u^{(k-1)}}{\\sqrt{|\\mathcal{N}(v)| |\\mathcal{N}(u)|}} + B^{(k)} h_v^{(k-1)} \\right)',
    description: 'Relational Graph Convolutional Network where nodes represent universe assets and edges encode supply-chain and return correlations.',
    primaryMetricName: 'Node Centrality Rank',
    primaryMetricValue: 'Top 3% (Core Leader)',
    confidenceScore: 92,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.42,
    complexity: 'O(|V| + |E|)',
    parameters: [
      { name: 'Edge Correlation Cutoff', symbol: 'r_min', value: 0.45, defaultVal: 0.40, description: 'Minimum correlation threshold to construct edge' },
      { name: 'Graph Convolution Layers', symbol: 'GCN', value: 3, defaultVal: 2, description: 'Hop depth for market information propagation' },
    ],
    interpretation: 'Asset serves as a central information-transmitter node in the semiconductor graph; shocks propagate positively to peer assets.',
    assumptions: ['Dynamic adjacency matrix updated every 5 sessions']
  },
  {
    id: 'M29_SPARSE_GAUSSIAN_PROCESS',
    name: 'Sparse Gaussian Process Regression (SGPR)',
    category: 'MACHINE_LEARNING',
    categoryLabel: 'Machine Learning & DL',
    equation: 'f(x) \\sim \\mathcal{GP}\\left(m(x), k(x, x\')\\right), \\quad k_{\\text{Mat}}(r) = \\sigma^2 \\frac{2^{1-\\nu}}{\\Gamma(\\nu)} \\left(\\sqrt{2\\nu} \\frac{r}{\\ell}\\right)^\\nu K_\\nu\\left(\\sqrt{2\\nu} \\frac{r}{\\ell}\\right)',
    description: 'Non-parametric Bayesian regression with Matérn 5/2 kernel providing closed-form epistemic and aleatoric predictive uncertainty intervals.',
    primaryMetricName: 'Credible Interval (95%)',
    primaryMetricValue: '[$142.2, $168.4]',
    confidenceScore: 94,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.22,
    complexity: 'O(M^2 * N)',
    parameters: [
      { name: 'Inducing Points', symbol: 'M', value: 50, defaultVal: 50, description: 'Pseudo-inputs for sparse O(M²N) scaling' },
      { name: 'Matérn Length-Scale', symbol: 'ℓ', value: 18.5, defaultVal: 15.0, description: 'Characteristic correlation decay period' },
    ],
    interpretation: 'Predictive mean indicates +11.4% appreciation with narrow 95% Bayesian uncertainty band, confirming high confidence.',
    assumptions: ['Smooth stationary covariance structure with Matérn ν=5/2']
  },

  // 6. Portfolio & Execution Optimization
  {
    id: 'M30_HIERARCHICAL_RISK_PARITY',
    name: 'Hierarchical Risk Parity (HRP)',
    category: 'PORTFOLIO_OPTIMIZATION',
    categoryLabel: 'Portfolio Optimization',
    equation: 'd_{i,j} = \\sqrt{\\frac{1 - \\rho_{i,j}}{2}}, \\quad w_i \\propto \\frac{1}{\\tilde{V}_i}',
    description: 'De Prado machine-learning portfolio allocation using hierarchical tree clustering and recursive bisection without matrix inversion.',
    primaryMetricName: 'Allocated HRP Weight',
    primaryMetricValue: '8.45% of Portfolio',
    confidenceScore: 96,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.65,
    complexity: 'O(N^2 log N)',
    parameters: [
      { name: 'Linkage Criterion', symbol: 'link', value: 'Quasi-Diagonal', defaultVal: 'Ward', description: 'Seriation cluster ordering method' },
      { name: 'Diversification Ratio', symbol: 'DR', value: 1.84, defaultVal: 1.50, description: 'Choueifaty portfolio diversification ratio' },
    ],
    interpretation: 'Bypasses Markowitz singularity instabilities; generates stable risk allocation resistant to correlation shocks.',
    assumptions: ['Tree hierarchy faithfully captures underlying economic groupings']
  },
  {
    id: 'M31_BLACK_LITTERMAN',
    name: 'Black-Litterman Bayesian Allocation',
    category: 'PORTFOLIO_OPTIMIZATION',
    categoryLabel: 'Portfolio Optimization',
    equation: 'E[R] = \\left[(\\tau \\Sigma)^{-1} + P^T \\Omega^{-1} P\\right]^{-1} \\left[(\\tau \\Sigma)^{-1} \\Pi + P^T \\Omega^{-1} Q\\right]',
    description: 'Combines reverse-optimized CAPM market equilibrium returns Π with explicit subjective views Q weighted by uncertainty Ω.',
    primaryMetricName: 'Blended Expected Return',
    primaryMetricValue: '+18.2% Ann.',
    confidenceScore: 93,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.45,
    complexity: 'O(N^3)',
    parameters: [
      { name: 'Prior Uncertainty Scalar', symbol: 'τ', value: 0.05, defaultVal: 0.05, description: 'Weight on CAPM market equilibrium prior' },
      { name: 'View Confidence', symbol: '1 - diag(Ω)', value: '85%', defaultVal: '75%', description: 'Assessed precision of proprietary quantitative signal' },
    ],
    interpretation: 'Bayesian posterior tilts asset weight +3.2% above market cap weight due to strong statistical edge and favorable risk profile.',
    assumptions: ['Market portfolio in equilibrium according to Reverse Optimization']
  },
  {
    id: 'M32_LEDOIT_WOLF_SHRINKAGE',
    name: 'Ledoit-Wolf Analytical Covariance Shrinkage',
    category: 'PORTFOLIO_OPTIMIZATION',
    categoryLabel: 'Portfolio Optimization',
    equation: '\\Sigma_{\\text{shrunk}} = \\delta^* F + (1 - \\delta^*) S, \\quad \\delta^* = \\frac{\\sum_{i,j} \\operatorname{Var}(s_{ij})}{\\sum_{i,j} (s_{ij} - f_{ij})^2}',
    description: 'Optimal convex combination of sample covariance matrix S with structured single-factor target F, minimizing quadratic loss.',
    primaryMetricName: 'Shrinkage Intensity (δ*)',
    primaryMetricValue: '0.284',
    confidenceScore: 97,
    signalDirection: 'BULLISH',
    historicalSharpe: 2.70,
    complexity: 'O(N^2)',
    parameters: [
      { name: 'Shrinkage Intensity', symbol: 'δ*', value: 0.284, defaultVal: 0.30, description: 'Optimal weight assigned to constant correlation target' },
      { name: 'Condition Number Reduction', symbol: 'κ(S)/κ(Σ)', value: '4.8x', defaultVal: '3.0x', description: 'Improvement in covariance matrix condition number' },
    ],
    interpretation: 'Eliminates sample covariance eigenvalue dispersion, cutting out-of-sample portfolio tracking error by 38%.',
    assumptions: ['Asymptotic optimality under general non-Gaussian return distributions']
  }
];

export function getQuantitativeModelsCount(): number {
  return FRONTIER_QUANTITATIVE_MODELS.length;
}

export function getModelsByCategory(category: QuantitativeModelDefinition['category']): QuantitativeModelDefinition[] {
  return FRONTIER_QUANTITATIVE_MODELS.filter(m => m.category === category);
}

export function computeConsensusSignal(models: QuantitativeModelDefinition[]): {
  bullishCount: number;
  bearishCount: number;
  neutralCount: number;
  meanConfidence: number;
  compositeVerdict: 'STRONG_BUY' | 'MODERATE_BUY' | 'NEUTRAL_WAIT' | 'HIGH_RISK_AVOID';
} {
  let bullish = 0;
  let bearish = 0;
  let neutral = 0;
  let totalConf = 0;

  for (const m of models) {
    totalConf += m.confidenceScore;
    if (m.signalDirection === 'BULLISH') bullish++;
    else if (m.signalDirection === 'BEARISH') bearish++;
    else neutral++;
  }

  const meanConfidence = Math.round(totalConf / Math.max(1, models.length));
  let compositeVerdict: 'STRONG_BUY' | 'MODERATE_BUY' | 'NEUTRAL_WAIT' | 'HIGH_RISK_AVOID' = 'MODERATE_BUY';

  if (bullish >= models.length * 0.7 && meanConfidence >= 88) {
    compositeVerdict = 'STRONG_BUY';
  } else if (bearish >= models.length * 0.4) {
    compositeVerdict = 'HIGH_RISK_AVOID';
  } else if (neutral > models.length * 0.5) {
    compositeVerdict = 'NEUTRAL_WAIT';
  }

  return {
    bullishCount: bullish,
    bearishCount: bearish,
    neutralCount: neutral,
    meanConfidence,
    compositeVerdict,
  };
}
