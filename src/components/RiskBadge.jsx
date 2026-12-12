const severityClasses = {
  Low: 'low',
  Moderate: 'moderate',
  High: 'high',
  Severe: 'severe',
  'No travel': 'no-travel',
}

export default function RiskBadge({ risk }) {
  return <span className={`risk-badge ${severityClasses[risk]}`}><span />{risk}</span>
}
