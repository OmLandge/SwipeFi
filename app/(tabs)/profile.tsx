import { View, Text, StyleSheet } from 'react-native';

export default function ProfileScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Profile</Text>
        <View style={styles.row}>
          <Text style={styles.label}>XP</Text>
          <Text style={styles.value}>1,250</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Level</Text>
          <Text style={styles.value}>2</Text>
        </View>
        <View style={styles.badgeRow}>
          <Text style={styles.badge}>Basic</Text>
          <Text style={styles.badge}>Streak Runner</Text>
          <Text style={styles.badge}>Dip Buyer</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    padding: 20,
  },
  card: {
    borderRadius: 16,
    backgroundColor: '#111827',
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: '#9ca3af',
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f9fafb',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#4b5563',
    color: '#e5e7eb',
    fontSize: 12,
  },
});

