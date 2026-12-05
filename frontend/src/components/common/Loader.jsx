const Loader = ({ message = 'Loading data...' }) => {
  return (
    <div className="loader-wrapper" role="status" aria-live="polite">
      <div className="spinner" />
      <span>{message}</span>
    </div>
  );
};

export default Loader;
