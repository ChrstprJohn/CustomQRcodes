export const pricingPlans = [
  {
    id: 'plan-free',
    name: 'Free',
    price: '₱0',
    signupHref: '/sign-in',
    description: 'Create your first dynamic QR codes and track how often they’re scanned.',
    features: ['5 dynamic QR codes', '1,000 scans per month', 'Editable destinations', 'Photo, logo, and classic designs', 'PNG downloads'],
  },
  {
    id: 'plan-pro',
    name: 'Pro',
    price: '₱100',
    period: '/ month',
    description: 'Run more QR campaigns and track performance with scan analytics.',
    features: ['100 dynamic QR codes', 'Higher scan limit', 'Advanced scan analytics', 'Export scan reports'],
  },
  {
    id: 'plan-enterprise',
    name: 'Enterprise',
    price: 'Custom',
    description: 'Create branded QR codes in bulk and export print-ready files.',
    features: ['Bulk spreadsheet import', 'Print-ready SVG downloads', 'Batch branding', 'Setup support'],
  },
]
