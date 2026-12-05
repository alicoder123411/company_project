import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const PriceChart = ({ data = [] }) => {
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Price Trend Data</h3>
        <p>Observed and predicted prices will display once market data is stored.</p>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="ticker" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="price" name="Observed Price" fill="#0f172a" radius={[4, 4, 0, 0]} />
          <Bar
            dataKey="predictedPrice"
            name="Predicted Price"
            fill="#2563eb"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PriceChart;
