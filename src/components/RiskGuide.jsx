import Icon from './Icon.jsx'
import RiskBadge from './RiskBadge.jsx'

export default function RiskGuide() {
  return (
    <section className="risk-guide" id="guide">
      <div className="guide-heading">
        <div className="section-kicker">HOW WE SCORE IT</div>
        <h2>Weather risk, made clear.</h2>
        <p>Checkpoint conditions are classified individually. Load weight can raise wind risk.</p>
      </div>
      <div className="risk-legend">
        <div><RiskBadge risk="Low" /><span>Wind &lt;25 mph<br />Rain &lt;0.10 in/hr<br />Snow &lt;0.5 in/hr</span></div>
        <div><RiskBadge risk="Moderate" /><span>Wind 25–34 mph<br />Rain 0.10–0.24 in/hr<br />Snow 0.5–0.99 in/hr</span></div>
        <div><RiskBadge risk="High" /><span>Wind 35–44 mph<br />Rain 0.25–0.49 in/hr<br />Snow 1.0–1.99 in/hr</span></div>
        <div><RiskBadge risk="Severe" /><span>Wind 45–54 mph<br />Rain 0.50–1.00 in/hr<br />Snow 2.0–3.00 in/hr</span></div>
        <div><RiskBadge risk="No travel" /><span>Wind ≥55 mph<br />Rain &gt;1.00 in/hr<br />Snow &gt;3.00 in/hr</span></div>
      </div>
      <p className="load-note"><Icon name="truck" size={14} /> Load adjustment: 45–54 mph + over 30,000 lb = no travel · 35–44 mph + over 40,000 lb = severe</p>
    </section>
  )
}
