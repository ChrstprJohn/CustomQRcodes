import React, { useId } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const weekdayLabel = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' })
const formatDay = date => dateLabel.format(new Date(date))

export default function ScanChart({ data }) {
  const fillId = useId()
  const upperBound = data.some(point => point.scans > 0) ? 'auto' : 1
  return <div className="account-scan-chart">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart accessibilityLayer aria-label="QR scans by day in UTC" data={data} margin={{ top: 8, right: 12, left: 12, bottom: 0 }}>
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--theme-accent)" stopOpacity={0.28} />
            <stop offset="95%" stopColor="var(--theme-accent)" stopOpacity={0.04} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.55} />
        <XAxis dataKey="date" interval={0} tickFormatter={date => weekdayLabel.format(new Date(date))}
          tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis hide allowDecimals={false} domain={[0, upperBound]} />
        <Tooltip labelFormatter={formatDay} cursor={{ stroke: 'var(--line)' }}
          contentStyle={{ background: 'var(--site-grain-layer), var(--panel)', borderColor: 'var(--line)', borderRadius: 8 }}
          labelStyle={{ color: 'var(--muted)' }} itemStyle={{ color: 'var(--ink)' }} />
        <Area name="Scans" dataKey="scans" type="monotone" stroke="var(--theme-accent)" strokeWidth={2}
          fill={`url(#${fillId})`} fillOpacity={1} isAnimationActive="auto" />
      </AreaChart>
    </ResponsiveContainer>
  </div>
}
