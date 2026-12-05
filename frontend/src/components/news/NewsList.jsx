import NewsCard from './NewsCard.jsx';

const NewsList = ({ articles = [] }) => {
  if (articles.length === 0) {
    return (
      <div className="empty-state">
        <h3>No News Articles Available</h3>
        <p>Financial news articles will appear here once news ingestion is executed.</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {articles.map((article) => (
        <NewsCard key={article.id || article.url} article={article} />
      ))}
    </div>
  );
};

export default NewsList;
