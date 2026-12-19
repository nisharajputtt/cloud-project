import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { moneyExact } from '../utils/format.js';

export default function RateCardPage({ rateCard }) {
  const rows = rateCard?.tableRows || [];

  return (
    <div className="stack-gap">
      <section className="panel rate-panel">
        <div className="panel-head">
          <div>
            <h3>Official ABES Cloud rate card</h3>
            <p>
              Single source of truth served from <code>/api/rate-card</code> · Version: {rateCard?.version || 'Hackathon-2026-P2'} · Currency: INR
            </p>
          </div>
          <span className="demo-tag">HACKATHON 2026 RATE CARD</span>
        </div>

        <div className="table-scroll mt-sm">
          <table className="data-table rate-data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Option</th>
                <th>Price</th>
                <th>Capacity / Billing Rule</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><span className="pill-soft">{row.category}</span></td>
                  <td><b>{row.option}</b></td>
                  <td className="price-cell"><strong>{row.price}</strong></td>
                  <td>{row.capacity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {rateCard && (
          <div className="formula-cards">
            <div className="formula-box">
              <b>Reserved IaaS Discount</b>
              <p>
                40% off on-demand VM hourly rate, always billed for {rateCard.reservedIaas?.billedHoursPerMonth} hours/month.
              </p>
              <small>
                Small: {moneyExact(rateCard.iaasVms?.small?.hourlyRate * 0.6)}/hr · Medium:{' '}
                {moneyExact(rateCard.iaasVms?.medium?.hourlyRate * 0.6)}/hr · Large:{' '}
                {moneyExact(rateCard.iaasVms?.large?.hourlyRate * 0.6)}/hr
              </small>
            </div>
            <div className="formula-box">
              <b>On-premise Amortization</b>
              <p>
                ₹2,40,000 one-time purchase amortized over 36 months + ₹3,000/month power & operations.
              </p>
              <small>
                {moneyExact(rateCard.onPremise?.monthlyAmortizedCost)} CapEx + {moneyExact(rateCard.onPremise?.monthlyOpsCost)} OpEx ={' '}
                <b>{moneyExact(rateCard.onPremise?.monthlyAmortizedCost + rateCard.onPremise?.monthlyOpsCost)}/server/month</b>
              </small>
            </div>
            <div className="formula-box">
              <b>Auto-scaling Capacity Rule</b>
              <p>
                Target utilization: {Math.round((rateCard.defaultTargetUtilization || 0.7) * 100)}% per instance. Scale-up delay:{' '}
                {rateCard.defaultScaleUpDelayHours || 1} hour.
              </p>
              <small>
                Effective req/s: Small 70 · PaaS 105 · Medium 140 · Large 280
              </small>
            </div>
          </div>
        )}

        <div className="info-note">
          <ShieldCheck size={16} />
          <span>{rateCard?.disclaimer || 'ABES Cloud is a fictional academic rate card for Cloud Hackathon 2026 Problem 2.'}</span>
        </div>
      </section>
    </div>
  );
}
