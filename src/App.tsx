import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { PortfolioPageV2 } from './pages/PortfolioPageV2.tsx'
import { EditorDashboard } from './pages/editor/EditorDashboard.tsx'
import { EditorLogin } from './pages/editor/EditorLogin.tsx'

/** Layout anterior, mantido em /v1 para comparação durante o protótipo. */
const PortfolioPageV1 = lazy(() =>
  import('./pages/PortfolioPage.tsx').then((m) => ({ default: m.PortfolioPage })),
)

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PortfolioPageV2 />} />
        <Route
          path="/v1"
          element={
            <Suspense fallback={null}>
              <PortfolioPageV1 />
            </Suspense>
          }
        />
        <Route path="/editor/login" element={<EditorLogin />} />
        <Route path="/editor" element={<EditorDashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
