import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

const DirectionChart = ({ data = [] }) => {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Direction Predictions</h3>
        <p>Predicted direction breakdown will appear after running predictions.</p>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="direction" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="count" name="Predictions" fill="#16a34a" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default DirectionChart;
