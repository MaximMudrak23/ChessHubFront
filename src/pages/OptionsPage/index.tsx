import s from './styles.module.scss'
import SteamContentWrapper from '../../components/SteamContentWrapper'
import OptionsScreen from '@/components/Modules/OptionsScreen';
import { SVG } from '@/constants/paths';
import BoardAndFiguresOption from './components/BoardAndFiguresOption';
import GameplayOption from './components/GameplayOption';

const OPTIONS_PAGE_OPTIONS = [
    {
        optionName: 'Board & Figures',
        title: 'Board & Figures',
        description: ['Settings for making your gameplay looks more better'],
        Component: BoardAndFiguresOption,
    },
    {
        optionName: 'Gameplay',
        title: 'Gameplay',
        Component: GameplayOption,
    },
];

export default function OptionsPage() {
    return (
        <SteamContentWrapper styleProps={{backgroundColor: 'transparent'}}>
            <div className={s.title}>
                <img src={SVG.gear} alt="Gear" draggable={false} />
                <h1>Options</h1>
            </div>

            <OptionsScreen options={OPTIONS_PAGE_OPTIONS} className={s.options_screen} />
        </SteamContentWrapper>
    )
}
