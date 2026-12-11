import House from 'lucide-react-native/icons/house';
import PawPrint from 'lucide-react-native/icons/paw-print';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';

import { OptionCard } from '../components/option-card';
import { Text } from '../components/ui/text';

export default function Home() {
  const forest = useCSSVariable('--color-forest');

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <ScrollView contentContainerClassName="w-full max-w-xl self-center gap-4 p-6">
        <Text variant="label" className="mt-8">
          CUIDACOLA
        </Text>
        <Text variant="display" accessibilityRole="header">
          Tu mascota, en buenas manos
        </Text>
        <Text className="mb-4">Cuidadores de confianza cerca de ti.</Text>
        <OptionCard
          icon={PawPrint}
          tone="forest"
          title="Busco quien cuide a mi mascota"
          description="Opiniones de reservas reales y pago protegido."
          delay={100}
        />
        <OptionCard
          icon={House}
          tone="coral"
          title="Quiero cuidar mascotas"
          description="Pon tus precios y horarios. Cobras al terminar el cuidado."
          delay={220}
        />
        <View className="flex-row items-center justify-center gap-2 py-4">
          <ShieldCheck size={18} color={String(forest)} />
          <Text variant="label">El dinero se libera cuando acaba el cuidado</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
