import React, { useEffect } from 'react';
import { useGameStore } from './state/useGameStore';
import LobbyScreen from './components/LobbyScreen';
import MatchmakingScreen from './components/MatchmakingScreen';
import GameHUD from './components/GameHUD';
import GameCanvas from './game/GameCanvas';
import VictoryScreen from './components/VictoryScreen';
import DefeatScreen from './components/DefeatScreen';
import LeaderboardScreen from './components/LeaderboardScreen';
import CosmeticsScreen from './components/CosmeticsScreen';

export default function App() {
  const { currentScreen, loadUserData } = useGameStore();

  // Load profile and user stats upon boot
  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  return (
    <div className="w-screen h-screen bg-slate-950 overflow-hidden text-slate-100 flex flex-col relative">
      {/* Dynamic screen routing */}
      {currentScreen === 'lobby' && <LobbyScreen />}
      
      {currentScreen === 'matchmaking' && <MatchmakingScreen />}
      
      {(currentScreen === 'drop' || currentScreen === 'playing') && (
        <div className="relative w-full h-full flex-1 overflow-hidden">
          {/* Main 3D Canvas element */}
          <GameCanvas />
          {/* Overlay HUD indicators */}
          <GameHUD />
        </div>
      )}

      {currentScreen === 'victory' && <VictoryScreen />}
      
      {currentScreen === 'defeat' && <DefeatScreen />}
      
      {currentScreen === 'leaderboard' && <LeaderboardScreen />}
      
      {currentScreen === 'cosmetics' && <CosmeticsScreen />}
    </div>
  );
}
