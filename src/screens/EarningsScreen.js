import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Text } from '../Typography';
import { Card, Header, SectionTitle } from '../components';
import { colors, font, radius } from '../theme';
import { api } from '../api/client';
import { bakuDate, dayLabel, monthLabel, money, shiftMonth, thisMonth } from '../format';

// Owner and managers: completed jobs for a month, AMAK's commission, and monthly payouts.
export default function EarningsScreen({ nav }) {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setData(null);
    api
      .get(`/partner/earnings?month=${month}`)
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e) => setError(e.message));
  }, [month]);

  const isCurrent = month === thisMonth();
  return (
    <View style={{ flex: 1 }}>
      <Header title="Earnings" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <View style={styles.monthBar}>
          <Pressable onPress={() => setMonth((m) => shiftMonth(m, -1))} hitSlop={10}>
            <Icon name="chevron-left" size={28} color={colors.black} />
          </Pressable>
          <Text style={font.h3}>{monthLabel(month)}</Text>
          <Pressable onPress={() => !isCurrent && setMonth((m) => shiftMonth(m, 1))} hitSlop={10} style={{ opacity: isCurrent ? 0.25 : 1 }}>
            <Icon name="chevron-right" size={28} color={colors.black} />
          </Pressable>
        </View>

        {error ? (
          <Text style={font.body}>{error}</Text>
        ) : !data ? (
          <ActivityIndicator color={colors.black} style={{ marginTop: 30 }} />
        ) : (
          <>
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>YOUR EARNINGS</Text>
              <Text style={styles.heroValue}>{money(data.net)}</Text>
              <Text style={styles.heroSub}>
                {data.jobs} completed job{data.jobs === 1 ? '' : 's'}
                {isCurrent ? ' so far this month' : ''}
              </Text>
            </View>
            <Card style={{ marginTop: 14 }}>
              <Line label="Jobs value" value={money(data.gross)} />
              <Line label="AMAK commission" value={`− ${money(data.commission)}`} />
              <Line label="Your earnings" value={money(data.net)} bold />
              <Line label="Cash you collected" value={money(data.cashCollected)} last />
            </Card>
            <Text style={[font.small, { marginTop: 8 }]}>
              Payouts are calculated on the 1st of each month for the month before.
            </Text>

            {data.payouts?.length ? (
              <>
                <SectionTitle>Payouts</SectionTitle>
                <Card>
                  {data.payouts.map((p, i) => (
                    <View key={p.id} style={[styles.row, i < data.payouts.length - 1 && styles.border]}>
                      <View style={{ flex: 1 }}>
                        <Text style={font.h3}>{monthLabel(bakuDate(p.periodStart).slice(0, 7))}</Text>
                        <Text style={font.small}>
                          {p.jobs} jobs · {p.status === 'paid' ? `paid ${dayLabel(p.paidAt)}` : 'to be paid'}
                        </Text>
                      </View>
                      <Text style={[font.h3, { color: p.status === 'paid' ? colors.green : colors.black }]}>{money(p.net)}</Text>
                    </View>
                  ))}
                </Card>
              </>
            ) : null}

            {data.items?.length ? (
              <>
                <SectionTitle>Completed jobs</SectionTitle>
                <Card>
                  {data.items.map((j, i) => (
                    <View key={j.id} style={[styles.row, i < data.items.length - 1 && styles.border]}>
                      <View style={{ flex: 1 }}>
                        <Text style={font.body}>{j.code}</Text>
                        <Text style={font.small}>
                          {dayLabel(j.completedAt)} · {j.paymentMethod === 'cash' ? 'cash' : 'card'}
                        </Text>
                      </View>
                      <Text style={font.h3}>{money(j.basePrice + j.extras)}</Text>
                    </View>
                  ))}
                </Card>
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const Line = ({ label, value, bold, last }) => (
  <View style={[styles.row, !last && styles.border]}>
    <Text style={[bold ? font.h3 : font.body, { flex: 1 }]}>{label}</Text>
    <Text style={bold ? font.h3 : font.body}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  hero: { backgroundColor: colors.black, borderRadius: radius.lg, padding: 20 },
  heroLabel: { color: '#BDBDBD', fontSize: 12, fontWeight: '700', letterSpacing: 1.5 },
  heroValue: { color: colors.yellow, fontSize: 38, fontWeight: '900', marginTop: 4 },
  heroSub: { color: colors.white, fontSize: 14, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  border: { borderBottomWidth: 1, borderBottomColor: colors.line },
});
