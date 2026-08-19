import React from 'react';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router';
import HomePage from './pages/HomePage';
import GamePage from './pages/GamePage';
import AppLayout from './layouts/AppLayout';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing & Avatar Customization Page */}
        <Route
          index
          element={<HomePage />}
        />

        {/* Game Room routes wrapped in AppLayout */}
        <Route element={<AppLayout />}>
          <Route
            path="game"
            element={<GamePage />}
          />
          {/* Backward-compatible alias for existing /draw links */}
          <Route
            path="draw"
            element={<GamePage />}
          />
        </Route>

        {/* Catch-all redirect */}
        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
