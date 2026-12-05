import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext.jsx';
import Sidebar from './components/common/Sidebar.jsx';
import Navbar from './components/common/Navbar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Assets from './pages/Assets.jsx';
import AssetDetails from './pages/AssetDetails.jsx';
import SentimentAnalysis from './pages/SentimentAnalysis.jsx';
import Predictions from './pages/Predictions.jsx';
import News from './pages/News.jsx';
import Evaluation from './pages/Evaluation.jsx';
import NotFound from './pages/NotFound.jsx';

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="app-shell">
          <Sidebar />
          <div className="main-area">
            <Navbar />
            <main className="page-content">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/assets" element={<Assets />} />
                <Route path="/assets/:ticker" element={<AssetDetails />} />
                <Route path="/sentiment" element={<SentimentAnalysis />} />
                <Route path="/predictions" element={<Predictions />} />
                <Route path="/news" element={<News />} />
                <Route path="/evaluation" element={<Evaluation />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
          </div>
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
