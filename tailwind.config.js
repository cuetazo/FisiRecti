const c = (n) => `rgb(var(--${n}) / <alpha-value>)`;
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: { extend: {
    colors: { bg: c('bg'), surface: c('surface'), 'surface-2': c('surface2'), border: c('border'), text: c('text'), 'text-2': c('text2'),
      primary: c('primary'), 'on-primary': c('onprimary'), soft: c('soft'), link: c('link'),
      success: c('success'), 'success-bg': c('successbg'), warning: c('warning'), 'warning-bg': c('warningbg'), danger: c('danger'), 'danger-bg': c('dangerbg') },
    fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
  } },
};
