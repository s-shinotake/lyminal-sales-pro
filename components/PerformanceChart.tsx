
import React from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, BarChart, Bar
} from 'recharts';
import { DailyData, MetricType } from '../types';
import { formatCurrency } from '../utils';

interface PerformanceChartProps {
  data: DailyData[];
}

const PerformanceChart: React.FC<PerformanceChartProps> = ({ data }) => {
  // Filter only days with activity for the chart to be readable
  const chartData = data
    .filter(d => (d.metrics[MetricType.RESPONSE] || 0) > 0)
    .map(d => ({
      name: d.date.split('-').slice(1).join('/'),
      sales: d.metrics[MetricType.SALES] || 0,
      responses: d.metrics[MetricType.RESPONSE] || 0,
      contracts: d.metrics[MetricType.CONTRACT] || 0,
      productivity: (d.metrics[MetricType.RESPONSE] || 0) > 0 
        ? (d.metrics[MetricType.SALES] || 0) / (d.metrics[MetricType.RESPONSE] || 1) 
        : 0
    }));

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
      <h3 className="text-lg font-bold mb-6 text-gray-800">進捗推移 & 生産性トレンド</h3>
      
      <div className="h-[300px] w-full mb-8">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
            <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
            <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
            <Tooltip 
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              formatter={(value: any, name: string) => [name === 'sales' ? formatCurrency(value) : value, name === 'sales' ? '売上' : '対応数']}
            />
            <Legend verticalAlign="top" height={36}/>
            <Area yAxisId="left" type="monotone" dataKey="sales" name="売上" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
            <Line yAxisId="right" type="monotone" dataKey="responses" name="対応数" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <h4 className="text-sm font-bold mb-4 text-gray-600">日別生産性 (売上 / 対応数)</h4>
      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} />
            <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} tickFormatter={(v) => `¥${v/1000}k`} />
            <Tooltip 
              formatter={(value: any) => [formatCurrency(value), '1件あたり生産性']}
            />
            <Bar dataKey="productivity" fill="#10b981" radius={[4, 4, 0, 0]} barSize={30} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PerformanceChart;
