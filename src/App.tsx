import './index.css';
import { useAppStore } from './store/appStore';
import PermissionsScreen from './screens/PermissionsScreen';
import SetupScreen from './screens/SetupScreen';
import MainScreen from './screens/MainScreen';
import ScannerScreen from './screens/ScannerScreen';
import AmountInputScreen from './screens/AmountInputScreen';
import ProcessingScreen from './screens/ProcessingScreen';
import SuccessScreen from './screens/SuccessScreen';
import FailureScreen from './screens/FailureScreen';

const SCREENS: Record<string, React.FC> = {
  permissions: PermissionsScreen,
  setup: SetupScreen,
  main: MainScreen,
  scanner: ScannerScreen,
  amount: AmountInputScreen,
  processing: ProcessingScreen,
  success: SuccessScreen,
  failure: FailureScreen,
};

export default function App() {
  const { currentScreen } = useAppStore();
  const ScreenComponent = SCREENS[currentScreen] || PermissionsScreen;

  return <ScreenComponent />;
}
