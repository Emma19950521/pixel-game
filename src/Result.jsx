import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';

function Result() {
  const location = useLocation();
  const navigate = useNavigate();
  
  const userId = location.state?.userId;
  const answers = location.state?.answers || [];
  const questionsCount = location.state?.questionsCount || 0;

  const [isLoading, setIsLoading] = useState(true);
  const [displayScore, setDisplayScore] = useState(0);
  const [targetScore, setTargetScore] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // 解決 React 18 兩次 render 造成重複送出的問題
  const hasSubmitted = useRef(false);
  const [answerDetails, setAnswerDetails] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const threshold = Number(import.meta.env.VITE_PASS_THRESHOLD) || 3;

  useEffect(() => {
    if (!userId) {
      navigate('/');
      return;
    }

    const submitAnswers = async () => {
      // ✅ 修正 StrictMode 的過早終止導致 finally() 提早讓 isLoading 變成 false 的 Bug
      if (hasSubmitted.current) return;
      hasSubmitted.current = true;

      try {
        const gasUrl = import.meta.env.VITE_GOOGLE_APP_SCRIPT_URL;
        if (!gasUrl || gasUrl === '這裡填入你的GAS網址') {
          console.log('Using mock score since GAS URL is not configured');
          setTargetScore(questionsCount); 
          setAnswerDetails([]);
          setIsLoading(false);
          return;
        }

        const payload = {
          id: userId,
          answers: answers,
          threshold: threshold
        };

        const res = await axios.post(gasUrl, payload, {
          headers: {
            'Content-Type': 'text/plain;charset=utf-8', 
          }
        });

        if (res.data && res.data.status === 'success') {
          setTargetScore(res.data.score);
          setAnswerDetails(res.data.details || null);
        } else {
          setErrorMsg(res.data?.message || 'FAILED TO SUBMIT DATA');
        }
      } catch (err) {
        setErrorMsg('NETWORK ERROR OR CORS ERROR: ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };

    submitAnswers();
  }, [userId, answers, navigate, threshold]);

  // 🎸 跑分動畫邏輯
  useEffect(() => {
    if (!isLoading && targetScore !== null) {
      if (displayScore < targetScore) {
        const timer = setTimeout(() => setDisplayScore(prev => prev + 1), 80);
        return () => clearTimeout(timer);
      }
    }
  }, [isLoading, targetScore, displayScore]);

  if (errorMsg) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        <h2 className="title text-secondary">SYSTEM ERROR</h2>
        <p className="text-secondary">{errorMsg}</p>
        <button className="btn mt-4" onClick={() => navigate('/')}>RETURN</button>
      </div>
    );
  }

  const isCountingDone = !isLoading && displayScore === targetScore;
  const isPass = targetScore >= threshold;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <h2 className="title mb-4">
        {isLoading ? 'VERIFYING ANSWERS...' : 'STAGE CLEARED?'}
      </h2>
      
      <div className="boss-img-container mb-4">
        {/* 動態更換大頭貼：計算中 -> 成績揭曉 */}
        <img 
          src={`https://api.dicebear.com/8.x/pixel-art/svg?seed=${isLoading ? 'evaluating' : (isPass ? 'happy_win' : 'skull_lose')}`} 
          alt="Result Avatar" 
          className="boss-img"
          style={{ width: '200px', height: '200px', filter: isLoading ? 'grayscale(100%) brightness(1.5)' : '' }}
        />
      </div>

      <div className="text-center">
        <h3 className="pixel-font">FINAL SCORE</h3>
        <div className="score-display" style={{ 
          color: (isLoading || !isCountingDone) ? '#00ffcc' : (isPass ? '#00ffcc' : '#ff007f'),
          transform: (isCountingDone && targetScore > 0) ? 'scale(1.2)' : 'scale(1)',
          transition: 'transform 0.3s ease'
        }}>
          <span style={{ display: 'inline-block', minWidth: '60px' }}>
            {isLoading ? '?' : displayScore}
          </span> / {questionsCount}
        </div>
        
        {/* 只有當動畫跑完或者零分才顯示最終結果字卡 */}
        <div style={{ minHeight: '40px', marginTop: '20px' }}>
          {isCountingDone && (
            isPass ? (
              <h2 className="text-primary pixel-font" style={{ animation: 'blink 1.5s infinite' }}>MISSION ACCOMPLISHED</h2>
            ) : (
              <h2 className="text-secondary pixel-font">MISSION FAILED</h2>
            )
          )}
        </div>

        {isCountingDone && answerDetails && answerDetails.length > 0 && (
          <div style={{ marginTop: '20px', width: '100%' }}>
            <button className="btn" onClick={() => setShowDetails(!showDetails)} style={{ width: '100%', marginBottom: '10px', fontSize: '0.8rem' }}>
              {showDetails ? 'HIDE RESULTS' : 'VIEW RESULTS'}
            </button>
            {showDetails && (
              <div className="result-details-box" style={{ textAlign: 'left', background: 'rgba(0,0,0,0.5)', borderRadius: '8px', maxHeight: '300px', overflowY: 'auto' }}>
                {answerDetails.map((detail, idx) => (
                  <div key={idx} className="detail-item" style={{ marginBottom: '15px', borderBottom: '1px solid #444', paddingBottom: '10px' }}>
                    <p style={{ lineHeight: '1.5', marginBottom: '5px' }}><strong>Q{idx + 1}:</strong> {detail.question}</p>
                    <p style={{ color: detail.isCorrect ? '#00ffcc' : '#ff007f', marginBottom: '5px', fontSize: '0.9rem' }}>
                      <strong>YOU:</strong> {detail.userAns}. {detail[detail.userAns] || ''} {detail.isCorrect ? '✅' : '❌'}
                    </p>
                    {!detail.isCorrect && (
                      <p style={{ color: '#00ffcc', fontSize: '0.9rem' }}>
                        <strong>ANSWER:</strong> {detail.correctAns}. {detail[detail.correctAns] || ''}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <button 
          className="btn" 
          style={{ width: '100%', marginTop: '30px', opacity: isCountingDone ? 1 : 0.5, pointerEvents: isCountingDone ? 'auto' : 'none' }} 
          onClick={() => navigate('/')}>
          PLAY AGAIN
        </button>
      </div>
    </div>
  );
}

export default Result;
