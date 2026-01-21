import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart, ReferenceLine } from 'recharts';
import { motion } from 'framer-motion';

export default function PriceGraph({ data, currentDate }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-muted-foreground">
        Loading price trends...
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-slate-200 rounded-xl p-3 shadow-lg"
        >
          <div className="text-xs text-muted-foreground mb-1">
            {new Date(data.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
          <div className="text-lg font-bold font-mono text-accent-foreground">
            ${data.price.toFixed(0)}
          </div>
        </motion.div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-80" data-testid="price-graph">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563EB" stopOpacity={0.1} />
              <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="date"
            stroke="#64748B"
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: '#E2E8F0' }}
            tickFormatter={(value) => {
              const date = new Date(value);
              return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            }}
          />
          <YAxis
            stroke="#64748B"
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: '#E2E8F0' }}
            tickFormatter={(value) => `$${value}`}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#2563EB', strokeWidth: 1 }} />
          {currentDate && (
            <ReferenceLine
              x={currentDate}
              stroke="#0F172A"
              strokeWidth={2}
              strokeDasharray="3 3"
              label={{ value: 'Selected Date', position: 'top', fill: '#0F172A', fontSize: 12 }}
            />
          )}
          <Area
            type="monotone"
            dataKey="price"
            stroke="#2563EB"
            strokeWidth={2}
            fill="url(#priceGradient)"
            animationDuration={1000}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}