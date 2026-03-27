import { HashRouter, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import Home from './Home';
import Game from './Game';
import Result from './Result';

function App() {
  // 背景偷偷預載 100 張圖片
  useEffect(() => {
    const preloadBossImages = async () => {
      // 開啟非同步不要卡住主執行緒，瀏覽器會利用閒置時間抓取
      for (let i = 1; i <= 100; i++) {
        const img = new Image();
        img.src = `https://api.dicebear.com/8.x/pixel-art/svg?seed=boss_${i}`;
      }
    };
    preloadBossImages();
  }, []);

  return (
    <HashRouter>
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/game" element={<Game />} />
          <Route path="/result" element={<Result />} />
        </Routes>
      </div>
    </HashRouter>
  );
}

export default App;
