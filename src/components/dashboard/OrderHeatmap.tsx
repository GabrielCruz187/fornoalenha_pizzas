import { WEEKDAY_LABELS, type Heatmap } from '../../lib/dashboardStats'
import { useChartPalette } from '../../lib/chartColors'

const WEEKDAY_NAMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Orders by weekday × hour. One sequential hue (darker = more orders) and the
 * count printed in every cell, so the chart never depends on color alone.
 */
export function OrderHeatmap({ data }: { data: Heatmap }) {
  const palette = useChartPalette()
  const [firstHour, lastHour] = data.hours
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, i) => firstHour + i)

  if (data.total === 0) {
    return <p className="py-8 text-center text-sm text-muted">Sem pedidos nos últimos 30 dias.</p>
  }

  return (
    <div>
      {data.peak && (
        <p className="mb-3 text-sm text-cream-dim">
          Horário de pico:{' '}
          <strong className="text-cream">
            {WEEKDAY_NAMES[data.peak.weekday]}, {pad(data.peak.hour)}h
          </strong>{' '}
          · {data.peak.count} {data.peak.count === 1 ? 'pedido' : 'pedidos'}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1 text-center text-xs">
          <caption className="sr-only">Pedidos por dia da semana e hora, nos últimos 30 dias</caption>
          <thead>
            <tr>
              <td />
              {hours.map((h) => (
                <th key={h} scope="col" className="min-w-8 pb-1 font-normal text-muted">
                  {pad(h)}h
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WEEKDAY_LABELS.map((label, weekday) => (
              <tr key={label}>
                <th scope="row" className="pr-2 text-left font-normal text-muted">
                  {label}
                </th>
                {hours.map((hour, hourIndex) => {
                  const count = data.counts[weekday][hour]
                  const ratio = data.max ? count / data.max : 0
                  return (
                    <td
                      key={hour}
                      title={`${WEEKDAY_NAMES[weekday]}, ${pad(hour)}h: ${count} ${count === 1 ? 'pedido' : 'pedidos'}`}
                      className="cell-in h-8 rounded-md font-medium"
                      style={{
                        animationDelay: `${(weekday + hourIndex) * 25}ms`,
                        background:
                          count === 0
                            ? 'transparent'
                            : `color-mix(in srgb, ${palette.sequentialHue} ${Math.round(18 + ratio * 82)}%, transparent)`,
                        color: ratio > 0.55 ? '#ffffff' : palette.labelStyle.fill,
                        boxShadow: count === 0 ? `inset 0 0 0 1px ${palette.grid}` : undefined,
                      }}
                    >
                      {count > 0 ? count : ''}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
