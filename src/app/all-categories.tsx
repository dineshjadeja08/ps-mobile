import { Redirect } from 'expo-router';

/** Older links to "All services" now open the Services tab, which lists every category. */
export default function AllServicesScreen() {
  return <Redirect href="/(tabs)/categories" />;
}
