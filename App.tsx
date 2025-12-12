import React, { useState, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import { PartyPopper, Heart, Play, RefreshCw, Trophy, Globe, UtensilsCrossed, X } from 'lucide-react';
import { generateRecipeFromVeggies } from './services/geminiService';
import { GenerationResult, Language, FoodItem, HighScore } from './types';
import { MAX_LIVES, TRANSLATIONS, FOOD_ITEMS, STORAGE_KEY } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAMEOVER'>('MENU');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [collectedItems, setCollectedItems] = useState<string[]>([]);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [loadingResult, setLoadingResult] = useState(false);
  const [gameResetTrigger, setGameResetTrigger] = useState(0);
  const [language, setLanguage] = useState<Language>('TH');
  
  // Order System State
  const [orderQueue, setOrderQueue] = useState<FoodItem[]>([]);
  const [shake, setShake] = useState(false); // Visual feedback for wrong hit

  // High Score State
  const [highScores, setHighScores] = useState<HighScore[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const t = TRANSLATIONS[language];

  // Load High Scores on Mount
  useEffect(() => {
    const savedScores = localStorage.getItem(STORAGE_KEY);
    if (savedScores) {
      try {
        setHighScores(JSON.parse(savedScores));
      } catch (e) {
        console.error("Failed to parse high scores", e);
      }
    }
  }, []);

  // Initialize Orders
  const generateOrders = (count: number) => {
    const newOrders = [];
    for (let i = 0; i < count; i++) {
      newOrders.push(FOOD_ITEMS[Math.floor(Math.random() * FOOD_ITEMS.length)]);
    }
    return newOrders;
  };

  const startGame = () => {
    setGameState('PLAYING');
    setScore(0);
    setLives(MAX_LIVES);
    setResult(null);
    setGameResetTrigger(prev => prev + 1);
    setOrderQueue(generateOrders(10)); // Start with 10 orders
  };

  const handleOrderComplete = () => {
    // Remove first item, add new item at end
    setOrderQueue(prev => {
        const next = [...prev.slice(1), FOOD_ITEMS[Math.floor(Math.random() * FOOD_ITEMS.length)]];
        return next;
    });
  };

  const handleWrongHit = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'TH' ? 'EN' : 'TH');
  };

  const updateHighScores = (finalScore: number) => {
    if (finalScore === 0) return; // Don't save 0 scores

    setHighScores(prevScores => {
      const newEntry: HighScore = { score: finalScore, date: new Date().toISOString() };
      const updatedScores = [...prevScores, newEntry]
        .sort((a, b) => b.score - a.score) // Sort descending
        .slice(0, 5); // Keep top 5
      
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedScores));
      return updatedScores;
    });
  };

  const handleGameOver = async (finalScore: number, items: string[]) => {
    updateHighScores(finalScore);
    setGameState('GAMEOVER');
    setCollectedItems(items);
    setLoadingResult(true);
    
    const aiResult = await generateRecipeFromVeggies(items, language);
    setResult(aiResult);
    setLoadingResult(false);
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString(language === 'TH' ? 'th-TH' : 'en-US', {
        day: 'numeric', month: 'short'
      });
    } catch {
      return '-';
    }
  };

  return (
    <div className={`relative w-full h-screen flex flex-col transition-all duration-200 bg-amber-50 ${shake ? 'translate-x-1 bg-red-50' : ''}`}>
      
      {/* Language Toggle */}
      <div className="absolute top-4 right-4 z-50">
        <button 
          onClick={toggleLanguage}
          className="flex items-center gap-2 px-3 py-1.5 glass-panel text-xs font-bold text-slate-600 hover:bg-white/80 transition-all shadow-sm"
        >
          <Globe className="w-4 h-4 text-orange-500" />
          {language}
        </button>
      </div>

      {/* Header / HUD */}
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-center z-10 pointer-events-none select-none">
        <div className="flex items-center gap-2">
          <div className="glass-panel px-4 py-2 flex items-center gap-3 border-orange-200 bg-white/80">
            <UtensilsCrossed className="w-6 h-6 text-orange-500" />
            <span className="text-3xl font-fun font-bold text-slate-700">
              {score}
            </span>
          </div>
        </div>
        
        <div className="flex gap-2 p-2 rounded-full glass-panel mr-16 bg-white/80">
          {[...Array(MAX_LIVES)].map((_, i) => (
             <Heart 
                key={i} 
                className={`w-6 h-6 ${i < lives ? 'text-red-500 fill-red-500' : 'text-slate-300 fill-slate-200'} transition-all duration-300`} 
             />
          ))}
        </div>
      </div>

      {/* Game Canvas */}
      <div className="flex-1 w-full h-full z-1 relative">
        <GameCanvas 
          isPlaying={gameState === 'PLAYING'} 
          onGameOver={handleGameOver}
          onScoreUpdate={setScore}
          onLivesUpdate={setLives}
          onOrderComplete={handleOrderComplete}
          onWrongHit={handleWrongHit}
          currentOrder={orderQueue[0] || null}
          gameResetTrigger={gameResetTrigger}
          language={language}
        />
      </div>

      {/* Order Queue (Bottom Bar) */}
      {gameState === 'PLAYING' && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 w-full max-w-2xl px-4 pointer-events-none">
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-3 shadow-xl border-4 border-orange-100 flex items-center justify-center gap-3 overflow-hidden relative">
                <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white to-transparent z-10"></div>
                <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent z-10"></div>
                
                {/* Current Target (Bigger) */}
                <div className="relative z-10 bg-orange-100 border-2 border-orange-400 rounded-xl p-3 min-w-[80px] h-[80px] flex items-center justify-center shadow-lg transform scale-110 transition-all">
                    <span className="text-5xl drop-shadow-md animate-bounce">{orderQueue[0]?.emoji}</span>
                    <div className="absolute -top-3 -right-3 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm animate-pulse">
                        NEXT
                    </div>
                </div>

                {/* Next Items */}
                <div className="flex gap-2 opacity-70">
                    {orderQueue.slice(1, 6).map((item, index) => (
                        <div key={index} className="bg-slate-100 border border-slate-200 rounded-lg p-2 w-[60px] h-[60px] flex items-center justify-center grayscale-[0.3]">
                            <span className="text-3xl">{item.emoji}</span>
                        </div>
                    ))}
                </div>
            </div>
            <p className="text-center text-slate-500 font-bold text-sm mt-2 drop-shadow-md text-white stroke-black">{t.comboBonus}</p>
        </div>
      )}

      {/* Main Menu */}
      {gameState === 'MENU' && (
        <div className="absolute inset-0 bg-orange-50/60 backdrop-blur-sm flex items-center justify-center z-20">
          <div className="glass-panel p-10 max-w-md w-full text-center relative overflow-hidden group shadow-2xl bg-white/80">
            <h1 className="text-6xl font-fun font-bold text-orange-500 mb-2 drop-shadow-sm tracking-tight">
              {t.title}
            </h1>
            <h2 className="text-3xl font-fun text-slate-500 mb-8 tracking-wide border-b-4 border-orange-200 pb-2 inline-block rounded-full px-4">
              {t.subtitle}
            </h2>
            
            <div className="space-y-4 mb-10 text-slate-600 font-medium text-lg">
              <p>{t.description}</p>
              <div className="flex justify-center gap-4 text-sm font-sans text-slate-500 bg-orange-50 py-2 rounded-xl mx-4">
                <span className="flex items-center gap-1"><span className="text-red-500 text-lg">❤️</span> {t.avoidBombs}</span>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <button 
                onClick={startGame}
                className="btn-primary group relative inline-flex items-center justify-center px-12 py-4 text-xl font-bold rounded-full font-fun tracking-wider w-full bg-gradient-to-r from-orange-400 to-red-400 border-none shadow-orange-200"
              >
                <Play className="w-6 h-6 mr-2 fill-white text-white" />
                {t.startGame}
              </button>

              <button 
                onClick={() => setShowLeaderboard(true)}
                className="inline-flex items-center justify-center px-6 py-3 bg-white text-orange-500 font-bold rounded-full hover:bg-orange-50 transition-colors border border-orange-200 shadow-sm"
              >
                <Trophy className="w-5 h-5 mr-2" />
                {t.topScores}
              </button>
            </div>
            
            <div className="mt-6 text-xs text-slate-400 font-mono">{t.autoPilotHint}</div>
          </div>
        </div>
      )}

      {/* Leaderboard Modal */}
      {showLeaderboard && (
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
           <div className="glass-panel p-6 max-w-sm w-full shadow-2xl relative bg-white border-none animate-bounce-in">
              <button 
                onClick={() => setShowLeaderboard(false)}
                className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-slate-400" />
              </button>

              <div className="text-center mb-6">
                 <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Trophy className="w-8 h-8 text-yellow-500" />
                 </div>
                 <h3 className="text-2xl font-fun font-bold text-slate-700">{t.topScores}</h3>
              </div>

              <div className="space-y-3 mb-6">
                {highScores.length > 0 ? (
                  highScores.map((entry, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                       <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm
                            ${i === 0 ? 'bg-yellow-400 text-yellow-900' : 
                              i === 1 ? 'bg-slate-300 text-slate-700' : 
                              i === 2 ? 'bg-orange-300 text-orange-900' : 'bg-slate-200 text-slate-500'}`}>
                            {i + 1}
                          </div>
                          <span className="font-bold text-slate-700 text-lg">{entry.score}</span>
                       </div>
                       <span className="text-xs text-slate-400 font-medium">{formatDate(entry.date)}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-slate-400">
                     <p>{t.noScores}</p>
                  </div>
                )}
              </div>
              
              <button 
                onClick={() => setShowLeaderboard(false)}
                className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-colors"
              >
                {t.close}
              </button>
           </div>
        </div>
      )}

      {/* Game Over Screen */}
      {gameState === 'GAMEOVER' && (
        <div className="absolute inset-0 bg-black/50 backdrop-blur-md flex items-center justify-center z-30 p-4">
           <div className="glass-panel p-8 max-w-lg w-full shadow-2xl overflow-y-auto max-h-[90vh] bg-white border-none">
             <div className="text-center mb-8 relative">
                <h2 className="text-5xl font-fun font-bold text-slate-700 mb-2 drop-shadow-sm">{t.gameOver}</h2>
                <div className="text-3xl text-orange-500 font-fun font-bold">{t.score}: {score}</div>
                
                {/* Check if High Score */}
                {highScores.length > 0 && score >= highScores[highScores.length - 1].score && (
                   <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-bold animate-pulse">
                      <Trophy className="w-4 h-4" /> New High Score!
                   </div>
                )}
             </div>

             <div className="bg-orange-50 rounded-xl p-6 mb-8 border border-orange-100 shadow-inner">
                <div className="flex items-center justify-center gap-3 mb-4 text-orange-600 border-b-2 border-orange-200 pb-2">
                  <UtensilsCrossed className="w-6 h-6" />
                  <h3 className="text-xl font-fun font-bold">{t.chefsCreation}</h3>
                </div>

                {loadingResult ? (
                  <div className="flex flex-col items-center py-6">
                    <div className="w-12 h-12 border-4 border-orange-300 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-slate-400 text-sm animate-pulse font-medium">{t.loadingRecipe}</p>
                  </div>
                ) : result ? (
                  <div className="space-y-4 animate-fade-in text-center">
                    <h4 className="text-2xl font-fun font-bold text-orange-600">{result.title}</h4>
                    <p className="text-slate-600 text-sm leading-relaxed font-medium bg-white p-3 rounded-lg shadow-sm">"{result.description}"</p>
                    <div className="mt-4 pt-4 border-t border-orange-200">
                      <p className="text-xs text-slate-400 uppercase font-bold mb-2 tracking-widest">{t.ingredientsHarvested}</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {result.items.slice(0, 10).map((item, i) => (
                          <span key={i} className="px-3 py-1 bg-white rounded-full text-xs text-slate-600 border border-slate-200 shadow-sm font-medium">{item}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-red-400 text-sm text-center">{t.errorRecipe}</p>
                )}
             </div>

             <div className="flex flex-col gap-3">
                <button 
                  onClick={startGame}
                  className="inline-flex justify-center items-center px-8 py-3 bg-white hover:bg-slate-50 text-orange-500 font-fun font-bold rounded-full border-2 border-orange-200 hover:border-orange-400 transition-all shadow-sm hover:shadow-md w-full"
                >
                  <RefreshCw className="w-5 h-5 mr-2" />
                  {t.playAgain}
                </button>
                
                <button 
                  onClick={() => setShowLeaderboard(true)}
                  className="inline-flex justify-center items-center px-8 py-3 text-slate-500 font-bold hover:text-orange-500 transition-colors"
                >
                  <Trophy className="w-5 h-5 mr-2" />
                  {t.topScores}
                </button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;