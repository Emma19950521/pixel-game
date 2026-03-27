import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';

function Game() {
  const location = useLocation();
  const navigate = useNavigate();
  const userId = location.state?.userId;

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]); // [{id: 1, answer: 'A'}, ...]
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  // 隨機關主圖片 seed (1-100)
  const [bossSeeds, setBossSeeds] = useState([]);

  useEffect(() => {
    if (!userId) {
      navigate('/');
      return;
    }

    const fetchQuestions = async () => {
      try {
        const gasUrl = import.meta.env.VITE_GOOGLE_APP_SCRIPT_URL;
        const count = Number(import.meta.env.VITE_QUESTION_COUNT) || 5;
        
        if (!gasUrl || gasUrl === '這裡填入你的GAS網址') {
          console.log('Using mock data since GAS URL is not configured');
          const mockData = Array.from({ length: count }).map((_, i) => ({
            id: i + 1,
            question: `【測試模式】測試題目 ${i + 1}：這是一個測試問題，用來確保UI正常運作？`,
            A: '這是選項A',
            B: '這是選項B',
            C: '這是選項C',
            D: '這是選項D',
            answer: 'A'
          }));
          setQuestions(mockData);
          setBossSeeds(mockData.map(() => Math.floor(Math.random() * 100) + 1));
          setIsLoading(false);
          return;
        }

        const res = await axios.get(`${gasUrl}?count=${count}`);
        if (res.data && res.data.status === 'success') {
          const fetchedData = res.data.data;
          setQuestions(fetchedData);
          // 為每題產生一個隨機 boss seed (1-100)
          setBossSeeds(fetchedData.map(() => Math.floor(Math.random() * 100) + 1));
        } else {
          setErrorMsg(res.data?.message || 'FAILED TO FETCH QUESTIONS');
        }
      } catch (err) {
        // 如果遇到 CORS 錯誤或網路問題
        setErrorMsg('NETWORK ERROR OR CORS ERROR: ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchQuestions();
  }, [userId, navigate]);

  const handleAnswer = (option) => {
    const currentQuestion = questions[currentIndex];
    const newAnswers = [...answers, { id: currentQuestion.id, answer: option }];
    setAnswers(newAnswers);

    if (currentIndex < questions.length - 1) {
      // 下一關
      setCurrentIndex(currentIndex + 1);
    } else {
      // 遊戲結束，前往結算頁面並送出所有答題記錄
      navigate('/result', { state: { userId, answers: newAnswers, questionsCount: questions.length } });
    }
  };

  if (isLoading) {
    return (
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <h2 className="loading-text">LOADING BOSSES...</h2>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        <h2 className="title text-secondary">SYSTEM ERROR</h2>
        <p className="text-secondary">{errorMsg}</p>
        <button className="btn mt-4" onClick={() => navigate('/')}>RETURN</button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        <h2 className="title text-secondary">NO QUESTIONS FOUND</h2>
        <button className="btn" onClick={() => navigate('/')}>RETURN</button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const currentBossSeed = bossSeeds[currentIndex];

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <span className="text-primary pixel-font">PLAYER: {userId}</span>
        <span className="text-secondary pixel-font">STAGE: {currentIndex + 1}/{questions.length}</span>
      </div>

      <div className="boss-img-container">
        <img 
          src={`https://api.dicebear.com/8.x/pixel-art/svg?seed=boss_${currentBossSeed}`} 
          alt="Boss" 
          className="boss-img"
        />
      </div>

      <div style={{ marginBottom: '30px', minHeight: '80px' }}>
        <h3 style={{ lineHeight: '1.8' }}>{currentQ.question}</h3>
      </div>

      <div style={{ marginTop: 'auto' }}>
        {['A', 'B', 'C', 'D'].map(opt => (
          currentQ[opt] && (
            <button 
              key={`${currentQ.id}-${opt}`}
              className="option-btn" 
              onClick={() => handleAnswer(opt)}
            >
              <span className="text-secondary pixel-font" style={{ marginRight: '10px' }}>{opt}.</span> 
              <span>{currentQ[opt]}</span>
            </button>
          )
        ))}
      </div>
    </div>
  );
}

export default Game;
