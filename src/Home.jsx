import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function Home() {
  const [userId, setUserId] = useState('');
  const [isReturning, setIsReturning] = useState(false);
  const navigate = useNavigate();

  // 檢查是否為曾經來過的玩家 (透過 LocalStorage 判斷)
  useEffect(() => {
    if (userId.trim().length > 0) {
      const history = JSON.parse(localStorage.getItem('pixel-game-users') || '[]');
      if (history.includes(userId)) {
        setIsReturning(true);
      } else {
        setIsReturning(false);
      }
    } else {
      setIsReturning(false);
    }
  }, [userId]);

  const handleStart = () => {
    if (!userId.trim()) return;

    // 紀錄到 localStorage
    const history = JSON.parse(localStorage.getItem('pixel-game-users') || '[]');
    if (!history.includes(userId)) {
      history.push(userId);
      localStorage.setItem('pixel-game-users', JSON.stringify(history));
    }

    navigate('/game', { state: { userId } });
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <h1 className="title">PIXEL QUIZ<br/>QUEST</h1>
      
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <p className="mb-4">ENTER YOUR ID TO START</p>
        <input 
          type="text" 
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          placeholder="PLAYER ID..."
          onKeyDown={(e) => {
            if(e.key === 'Enter') handleStart();
          }}
        />
        
        <div style={{ minHeight: '30px', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {isReturning && (
            <p className="text-primary pixel-font" style={{ fontSize: '0.8rem', margin: 0 }}>
              WELCOME BACK, {userId}!
            </p>
          )}
        </div>

        <button 
          className="btn" 
          onClick={handleStart}
          disabled={!userId.trim()}
          style={{ width: '100%' }}
        >
          START GAME
        </button>
      </div>
    </div>
  );
}

export default Home;
