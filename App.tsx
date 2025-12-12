import React, { useState } from 'react';
import GameCanvas from './components/GameCanvas';
import { ChefHat, Heart, Play, RefreshCw, Trophy, Zap, Sparkles, Globe } from 'lucide-react';
import { generateRecipeFromVeggies } from './services/geminiService';
import { RecipeResult, Language } from './types';
import { MAX_LIVES, TRANSLATIONS } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAMEOVER'>('MENU');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [collectedVeggies, setCollectedVeggies] = useState<string[]>([]);
  const [recipe, setRecipe] = useState<RecipeResult | null>(null);
  const [loadingRecipe, setLoadingRecipe] = useState(false);
  const [gameResetTrigger, setGameResetTrigger] = useState(0);
  const [isBonusActive, setIsBonusActive] = useState(false);
  const [language, setLanguage] = useState<Language>('TH');

  const t = TRANSLATIONS[language];

  const startGame = () => {
    setGameState('PLAYING');
    setScore(0);
    setLives(MAX_LIVES);
    setRecipe(null);
    setIsBonusActive(false);
    setGameResetTrigger(prev => prev + 1);
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'TH' ? 'EN' : 'TH');
  };

  const handleGameOver = async (finalScore: number, veggies: string[]) => {
    setGameState('GAMEOVER');
    setCollectedVeggies(veggies);
    setLoadingRecipe(true);
    setIsBonusActive(false);
    
    // Call Gemini with current language
    const result = await generateRecipeFromVeggies(veggies, language);
    setRecipe(result);
    setLoadingRecipe(false);
  };

  return (
    <div className={`relative w-full h-screen flex flex-col transition-all duration-700 ${isBonusActive ? 'shadow-[inset_0_0_50px_rgba(255,215,0,0.3)]' : ''}`}>
      {/* Bonus Effect Overlay */}
      {isBonusActive && (
        <div className="absolute inset-0 pointer-events-none z-0 opacity-20 bg-gradient-to-r from-yellow-900/40 via-purple-900/40 to-yellow-900/40 animate-pulse mix-blend-screen" />
      )}

      {/* Language Toggle */}
      <div className="absolute top-4 right-4 z-50">
        <button 
          onClick={toggleLanguage}
          className="flex items-center gap-2 px-3 py-1.5 glass-panel rounded-full text-xs font-bold text-gold-gradient hover:bg-white/10 transition-all border border-yellow-500/30"
        >
          <Globe className="w-4 h-4 text-yellow-500" />
          {language}
        </button>
      </div>

      {/* Header / HUD */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-10 pointer-events-none select-none">
        <div className="flex items-center gap-2">
          <div className={`glass-panel px-4 py-2 rounded-full flex items-center gap-3 transition-all duration-300 ${isBonusActive ? 'border-yellow-400 shadow-[0_0_20px_rgba(255,215,0,0.6)]' : 'border-white/10'}`}>
            <Trophy className={`w-6 h-6 ${isBonusActive ? 'text-yellow-300 animate-bounce' : 'text-yellow-500'}`} />
            <span className={`text-3xl font-cinzel font-bold ${isBonusActive ? 'text-gold-gradient drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]' : 'text-gray-200'}`}>
              {score}
            </span>
            {isBonusActive && (
               <div className="flex items-center gap-1 ml-2 bg-yellow-500/20 px-2 py-0.5 rounded-lg border border-yellow-500/50">
                 <Sparkles className="w-4 h-4 text-yellow-300" />
                 <span className="text-xs font-bold text-yellow-200 tracking-wider">{t.bonus}</span>
               </div>
            )}
          </div>
        </div>
        
        <div className="flex gap-2 p-2 rounded-full glass-panel border-red-900/30 mr-16">
          {[...Array(MAX_LIVES)].map((_, i) => (
             <Heart 
                key={i} 
                className={`w-6 h-6 ${i < lives ? 'text-red-500 fill-red-600 drop-shadow-[0_0_8px_rgba(220,38,38,0.8)]' : 'text-gray-700 fill-gray-900/50'} transition-all duration-300`} 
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
          onBonusChange={setIsBonusActive}
          gameResetTrigger={gameResetTrigger}
          language={language}
        />
      </div>

      {/* Menus */}
      {gameState === 'MENU' && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-20">
          <div className="glass-panel p-10 rounded-3xl max-w-md w-full text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-tr from-yellow-500/10 via-purple-500/5 to-transparent pointer-events-none" />
            
            <h1 className="text-6xl font-cinzel font-bold text-gold-gradient mb-2 drop-shadow-xl tracking-tighter">
              {t.title}
            </h1>
            <h2 className="text-4xl font-cinzel text-white/90 mb-8 tracking-widest border-b border-yellow-500/30 pb-4 inline-block">
              {t.subtitle}
            </h2>
            
            <div className="space-y-4 mb-10 text-gray-300 font-playfair italic text-lg">
              <p>{t.description}</p>
              <div className="flex justify-center gap-4 text-sm not-italic font-sans text-gray-400">
                <span className="flex items-center gap-1"><span className="text-red-500">💣</span> {t.avoidBombs}</span>
                <span className="flex items-center gap-1"><span className="text-yellow-400">🌈</span> {t.comboBonus}</span>
              </div>
            </div>

            <button 
              onClick={startGame}
              className="group relative inline-flex items-center justify-center px-10 py-4 text-lg font-bold text-white transition-all duration-300 bg-gradient-to-r from-yellow-700 via-yellow-600 to-yellow-700 bg-[length:200%_auto] hover:bg-right rounded-xl shadow-[0_4px_20px_rgba(234,179,8,0.3)] hover:shadow-[0_6px_25px_rgba(234,179,8,0.5)] border border-yellow-500/50 font-cinzel tracking-wider"
            >
              <Play className="w-5 h-5 mr-3 fill-yellow-200 text-yellow-200" />
              {t.startGame}
            </button>
            
            <div className="mt-6 text-xs text-gray-500 font-mono">{t.autoPilotHint}</div>
          </div>
        </div>
      )}

      {gameState === 'GAMEOVER' && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-30 p-4">
           <div className="glass-panel p-8 rounded-2xl max-w-lg w-full shadow-2xl overflow-y-auto max-h-[90vh] border-t border-red-900/50">
             <div className="text-center mb-8 relative">
                <h2 className="text-5xl font-cinzel font-bold text-transparent bg-clip-text bg-gradient-to-b from-red-400 to-red-800 mb-2 drop-shadow-sm">{t.gameOver}</h2>
                <div className="text-3xl text-gold-gradient font-playfair italic">{t.score}: {score}</div>
             </div>

             <div className="bg-black/40 rounded-xl p-6 mb-8 border border-white/5">
                <div className="flex items-center justify-center gap-3 mb-4 text-yellow-400/90 border-b border-white/5 pb-2">
                  <ChefHat className="w-6 h-6" />
                  <h3 className="text-xl font-cinzel font-bold">{t.chefsCreation}</h3>
                </div>

                {loadingRecipe ? (
                  <div className="flex flex-col items-center py-6">
                    <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mb-4 shadow-[0_0_15px_rgba(234,179,8,0.4)]"></div>
                    <p className="text-yellow-200/70 text-sm animate-pulse font-playfair italic">{t.loadingRecipe}</p>
                  </div>
                ) : recipe ? (
                  <div className="space-y-4 animate-fade-in text-center">
                    <h4 className="text-2xl font-playfair font-bold text-yellow-200">{recipe.dishName}</h4>
                    <p className="text-gray-300 text-sm leading-relaxed italic font-serif opacity-80">"{recipe.description}"</p>
                    <div className="mt-4 pt-4 border-t border-white/10">
                      <p className="text-xs text-yellow-500/60 uppercase font-semibold mb-2 tracking-widest">{t.ingredientsHarvested}</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {recipe.ingredientsUsed.slice(0, 8).map((ing, i) => (
                          <span key={i} className="px-3 py-1 bg-white/5 rounded-full text-xs text-gray-300 border border-white/10 shadow-sm">{ing}</span>
                        ))}
                        {recipe.ingredientsUsed.length > 8 && <span className="text-xs text-gray-500 self-center">{t.more}</span>}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-red-400 text-sm text-center italic">{t.errorRecipe}</p>
                )}
             </div>

             <div className="flex justify-center">
                <button 
                  onClick={startGame}
                  className="inline-flex items-center px-8 py-3 bg-white/5 hover:bg-white/10 text-yellow-400 hover:text-yellow-200 font-cinzel font-bold rounded-lg border border-yellow-500/30 transition-all hover:border-yellow-500/60 hover:shadow-[0_0_15px_rgba(234,179,8,0.2)]"
                >
                  <RefreshCw className="w-5 h-5 mr-2" />
                  {t.playAgain}
                </button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;