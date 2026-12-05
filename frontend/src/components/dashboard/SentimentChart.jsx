import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import { SENTIMENT_COLORS } from '../../utils/constants.js';

const COLORS = [
  SENTIMENT_COLORS.positive,
  SENTIMENT_COLORS.neutral,
  SENTIMENT_COLORS.negative,
];

const SentimentChart = ({ data = [] }) => {
  const hasValues = data.some((d) => Number(d.value) > 0);

  if (!hasValues) {
    return (
      <div className="empty-state">
        <h3>No Sentiment Distribution Data</h3>
        <p>Sentiment counts will appear here once social or news data is ingested.</p>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={3}
          >
            {data.map((entry, idx) => (
              <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default SentimentChart;
