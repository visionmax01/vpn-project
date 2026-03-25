import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet, View, ActivityIndicator } from 'react-native';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { VpnProvider } from './context/VpnContext.js';
import LoginScreen from './screens/LoginScreen.js';
import HomeScreen from './screens/HomeScreen.js';
import ServerScreen from './screens/ServerScreen.js';
import ConnectScreen from './screens/ConnectScreen.js';
import UsageScreen from './screens/UsageScreen.js';

function AppInner() {
  const { ready, signedIn } = useAuth();
  const [route, setRoute] = useState('home');

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (!signedIn) {
    return <LoginScreen />;
  }

  if (route === 'servers') {
    return <ServerScreen onBack={() => setRoute('home')} />;
  }
  if (route === 'connect') {
    return <ConnectScreen onBack={() => setRoute('home')} />;
  }
  if (route === 'usage') {
    return <UsageScreen onBack={() => setRoute('home')} />;
  }

  return (
    <HomeScreen
      onServers={() => setRoute('servers')}
      onConnect={() => setRoute('connect')}
      onUsage={() => setRoute('usage')}
    />
  );
}

export default function App() {
  return (
    <SafeAreaView style={styles.safe}>
      <AuthProvider>
        <VpnProvider>
          <StatusBar style="light" />
          <AppInner />
        </VpnProvider>
      </AuthProvider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b1220' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0b1220' },
});
