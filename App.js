import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet, TextInput, Alert, ScrollView, useColorScheme, Vibration, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

const STORAGE_KEY = '@checkme_entries_v4';
function todayKey() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

const MOODS = [
  { id: 'good', label: 'Bien', color: ['#A5D6A7', '#66BB6A'] },
  { id: 'neutral', label: 'Moyen', color: ['#FFD54F', '#FFA726'] },
  { id: 'bad', label: 'Mal', color: ['#EF9A9A', '#E53935'] }
];

export default function App() {
  const colorScheme = useColorScheme();
  const dark = colorScheme === 'dark';
  const [entries, setEntries] = useState({});
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    setTimeout(() => setShowSplash(false), 1800);
    loadEntries();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const k = todayKey();
    if (entries[k]) {
      setSelected(entries[k].mood);
      setNote(entries[k].note || '');
    }
  }, [loaded]);

  async function loadEntries() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) setEntries(JSON.parse(raw));
      setLoaded(true);
    } catch (e) {
      console.warn('load error', e);
    }
  }

  async function saveSelected() {
    if (!selected) {
      Alert.alert('Choisis ton humeur', 'Sélectionne ton humeur avant d’enregistrer.');
      return;
    }
    const k = todayKey();
    const next = { ...entries, [k]: { mood: selected, note } };
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEntries(next);
      Vibration.vibrate(60);
      Alert.alert('✅ Enregistré', 'Ton humeur du jour est enregistrée.');
    } catch (e) {
      Alert.alert('Erreur', 'Impossible d’enregistrer.');
    }
  }

  function clearAll() {
    Alert.alert('Confirmer', "Supprimer tout l'historique ?", [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Oui', style: 'destructive', onPress: async () => {
        await AsyncStorage.removeItem(STORAGE_KEY);
        setEntries({});
        setSelected(null);
        setNote('');
      }}
    ]);
  }

  function renderMoodButton(m) {
    const active = selected === m.id;
    return (
      <Animated.View entering={FadeInDown.delay(100)} style={{ flex:1, marginHorizontal:6 }} key={m.id}>
        <TouchableOpacity onPress={() => { setSelected(m.id); Vibration.vibrate(20); }}>
          <LinearGradient colors={m.color} style={[styles.moodBtn, active && styles.moodBtnActive]}>
            <Text style={[styles.moodLabel, active && styles.moodLabelActive]}>{m.label}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  function entriesList() {
    const arr = Object.keys(entries)
      .map(d => ({ date: d, ...entries[d] }))
      .sort((a,b) => b.date.localeCompare(a.date));

    return (
      <FlatList
        data={arr}
        keyExtractor={item => item.date}
        renderItem={({item}) => (
          <Animated.View entering={FadeInUp.delay(150)} style={[styles.entryCard, dark && {backgroundColor:'#1e1e1e'}]}>
            <Text style={[styles.entryDate, dark && {color:'#ddd'}]}>{item.date}</Text>
            <Text style={[styles.entryMood, dark && {color:'#bbb'}]}>{MOODS.find(m=>m.id===item.mood)?.label || '—'}</Text>
            {item.note ? <Text style={[styles.entryNote, dark && {color:'#aaa'}]}>{item.note}</Text> : null}
          </Animated.View>
        )}
        ListEmptyComponent={<Text style={{textAlign:'center', color: dark ? '#888':'#666'}}>Aucun enregistrement.</Text>}
      />
    );
  }

  function monthSummary() {
    const today = new Date();
    const cutoff = new Date();
    cutoff.setDate(today.getDate() - 29);
    const counts = { good:0, neutral:0, bad:0 };
    Object.entries(entries).forEach(([date, val]) => {
      const d = new Date(date + 'T00:00:00');
      if (d >= cutoff && d <= today) counts[val.mood] = (counts[val.mood]||0) + 1;
    });
    return (
      <Animated.View entering={FadeInDown.delay(200)} style={[styles.summaryBox, dark && {backgroundColor:'#222'}]}>
        <Text style={[styles.summaryTitle, dark && {color:'#eee'}]}>Résumé du mois</Text>
        <View style={styles.summaryRow}>
          {MOODS.map(m => (
            <View key={m.id} style={styles.summaryItem}>
              <LinearGradient colors={m.color} style={styles.summaryBadge} />
              <Text style={[styles.summaryCount, dark && {color:'#eee'}]}>{counts[m.id] || 0}</Text>
              <Text style={[styles.summaryLabel, dark && {color:'#bbb'}]}>{m.label}</Text>
            </View>
          ))}
        </View>
      </Animated.View>
    );
  }

  if (showSplash) {
    return (
      <LinearGradient colors={['#000', '#222']} style={styles.splashContainer}>
        <Animated.View entering={FadeInUp.duration(1000)}>
          <Image source={require('./assets/logo.png')} style={styles.logo} />
          <Text style={styles.splashText}>CheckMe</Text>
        </Animated.View>
      </LinearGradient>
    );
  }

  const bgColor = dark ? '#111' : '#fafafa';
  const textColor = dark ? '#eee' : '#111';

  return (
    <ScrollView style={[styles.container,{backgroundColor:bgColor}]}> 
      <Animated.Text entering={FadeInDown.duration(600)} style={[styles.header,{color:textColor}]}>CheckMe</Animated.Text>
      <Text style={[styles.subtitle,{color:dark?'#aaa':'#666'}]}>Ton humeur du jour 🌿</Text>

      <View style={styles.moodsRow}>{MOODS.map(renderMoodButton)}</View>

      <TextInput
        placeholder="Pourquoi ça allait (ou pas) ?"
        placeholderTextColor={dark?'#777':'#aaa'}
        value={note}
        onChangeText={setNote}
        multiline
        style={[styles.noteInput, dark && {backgroundColor:'#1a1a1a', color:'#eee', borderColor:'#333'}]}
      />

      <TouchableOpacity style={styles.saveBtn} onPress={saveSelected}>
        <LinearGradient colors={dark?['#444','#222']:['#333','#111']} style={styles.saveGradient}>
          <Text style={styles.saveBtnText}>Enregistrer</Text>
        </LinearGradient>
      </TouchableOpacity>

      {monthSummary()}

      <View style={styles.historyBox}>
        <Text style={[styles.sectionTitle,{color:textColor}]}>Historique</Text>
        {entriesList()}
      </View>

      <View style={styles.footerRow}>
        <TouchableOpacity onPress={clearAll}><Text style={[styles.link,{color: dark?'#f55':'#c00'}]}>Supprimer tout</Text></TouchableOpacity>
        <Text style={[styles.version,{color:dark?'#777':'#999'}]}>v1.0</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex:1, padding:20 },
  header: { fontSize:30, fontWeight:'800', textAlign:'center', marginTop:20 },
  subtitle: { textAlign:'center', marginBottom:20 },
  moodsRow: { flexDirection:'row', justifyContent:'space-around', marginBottom:18 },
  moodBtn: { paddingVertical:16, borderRadius:16, alignItems:'center' },
  moodBtnActive: { transform:[{scale:1.05}], opacity:0.9 },
  moodLabel: { color:'#fff', fontWeight:'600' },
  moodLabelActive: { textDecorationLine:'underline' },
  noteInput: { backgroundColor:'#fff', borderRadius:12, padding:14, minHeight:80, textAlignVertical:'top', fontSize:14, borderWidth:1, borderColor:'#eee', marginBottom:16 },
  saveBtn: { borderRadius:12, overflow:'hidden', marginBottom:20 },
  saveGradient: { padding:14, alignItems:'center', borderRadius:12 },
  saveBtnText: { color:'#fff', fontWeight:'700', fontSize:16 },
  historyBox: { marginTop:8 },
  sectionTitle: { fontWeight:'700', marginBottom:10, fontSize:16 },
  entryCard: { backgroundColor:'#fff', borderRadius:12, padding:12, marginBottom:8, shadowColor:'#000', shadowOpacity:0.05, shadowRadius:4, elevation:1 },
  entryDate: { fontWeight:'600', color:'#333' },
  entryMood: { fontSize:14, color:'#666', marginTop:2 },
  entryNote: { marginTop:6, color:'#555', fontStyle:'italic' },
  footerRow: { marginTop:20, flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingBottom:20 },
  link: { color:'#c00' },
  version: { color:'#999' },
  summaryBox: { backgroundColor:'#fff', borderRadius:14, padding:14, shadowColor:'#000', shadowOpacity:0.05, shadowRadius:5, elevation:1, marginBottom:20 },
  summaryTitle: { fontWeight:'700', marginBottom:8, textAlign:'center' },
  summaryRow: { flexDirection:'row', justifyContent:'space-around' },
  summaryItem: { alignItems:'center' },
  summaryBadge: { width:20, height:20, borderRadius:10, marginBottom:4 },
  summaryCount: { fontSize:16, fontWeight:'700' },
  summaryLabel: { fontSize:12 },
  splashContainer: { flex:1, justifyContent:'center', alignItems:'center' },
  logo: { width:100, height:100, borderRadius:20, marginBottom:20 },
  splashText: { color:'#fff', fontSize:28, fontWeight:'700', textAlign:'center' }
});
