import s from './styles.module.scss'
import ChessBoard from './components/ChessBoard'
import SidePanel from './components/SidePanel'
import { selectPieceDisplayMode, useUserStore } from '@/store/userStore'
import { selectPremoveMode } from '@/store/gameplayPreferencesStore'
import { useGameStore } from '@/store/gameStore'
import { useLocation, useParams } from 'react-router-dom';
import { useLoadGame } from './components/ChessBoard/hooks/useLoadGame'
import { useGameSounds } from './hooks/useGameSounds'
import { useMoveNavigation } from './hooks/useMoveNavigation'
import { canAnalyzePosition } from './utils/moveNavigation'
import { getMissingPieces } from './utils/capturedPieces'

export default function GamePage() {
    const { id } = useParams();
    const { state } = useLocation();

    const user = useUserStore(s => s.user);
    const pieceDisplayMode = useUserStore(selectPieceDisplayMode);
    const premoveMode = useUserStore(selectPremoveMode);
    const players = useGameStore(s => s.players);
    const currentTurn = useGameStore(s => s.currentTurn);
    const moves = useGameStore(s => s.moves);
    const pieces = useGameStore(s => s.pieces);
    const lastMove = useGameStore(s => s.lastMove);
    const winnerSide = useGameStore(s => s.winnerSide);
    const gameId = useGameStore(s => s.gameId);
    const isActive = useGameStore(s => s.isActive);
    const clock = useGameStore(s => s.clock);
    const gameStatus = useGameStore(s => s.gameStatus);
    const canAnalyze = useGameStore(canAnalyzePosition);
    const isMovePending = useGameStore(s => s.isMovePending);
    
    const isLoaded = useLoadGame(id);
    useGameSounds(isLoaded ? id : undefined);
    const navigation = useMoveNavigation(id);
    
    const currentPlayer = user && players
        ? Object.values(players).find(p => String(p.userId) === String(user.id))
        : null;
    
    if (!isLoaded || !user || !players || gameId !== id) return null;
    
    const currentUserSide = currentPlayer?.side ?? null;
    const perspective = currentPlayer?.side ?? 'white';
    const displayTurn = navigation.position?.currentTurn ?? currentTurn;
    const displayedPieces = navigation.position?.pieces ?? pieces;
    const analysisMode = navigation.canNavigate && (!isActive || navigation.position !== null);
    const canInteract = analysisMode
        ? canAnalyze && !navigation.analysisMate
        : !isMovePending && isActive && gameStatus === 'playing' &&
            currentUserSide !== null && (currentUserSide === currentTurn || premoveMode === 'off');
    // Keep a held piece selected across the opponent's move, up to our next turn.
    const preparing = canInteract && !analysisMode && currentUserSide !== currentTurn;
    const interactionPly = navigation.navigationPly + (preparing ? 1 : 0);
    const interactionTurn = preparing ? currentUserSide : displayTurn;

    return (
        <section className={s.game_page}>
            <ChessBoard
                key={gameId}
                interactionKey={`${navigation.viewRevision}:${interactionPly}:${interactionTurn}:${canInteract}:${analysisMode}`}
                canInteract={canInteract}
                analysisMode={analysisMode}
                analysisMate={navigation.analysisMate}
                currentUserSide={currentUserSide}
                perspective={perspective}
                currentTurn={displayTurn}
                winnerSide={winnerSide}
                showBoardResult={!isActive && navigation.position === null}
                pieces={displayedPieces}
                animationPieces={navigation.animationPieces}
                lastMove={navigation.position ? navigation.position.lastMove : lastMove}
            />
            <SidePanel
                key={gameId}
                players={players}
                moves={moves}
                missingPieces={getMissingPieces(displayedPieces, pieceDisplayMode)}
                perspective={perspective}
                currentTurn={displayTurn}
                clock={isActive ? clock : null}
                isSpectator={!currentPlayer}
                matchFoundAt={state?.matchFoundAt}
                viewedPly={navigation.viewedPly}
                canNavigate={navigation.canNavigate}
                onSelectPly={navigation.selectPly}
                navigationPly={navigation.navigationPly}
                lastNavigationPly={navigation.lastNavigationPly}
                isVariation={navigation.isVariation}
                onNavigate={navigation.navigatePosition}
            />
        </section>
    )
}
