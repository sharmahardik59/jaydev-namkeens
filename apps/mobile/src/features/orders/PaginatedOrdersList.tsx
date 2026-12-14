import React, { useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { DEFAULT_PAGE_SIZE, paginateAndFilter, type Order } from '@jaydev/domain';
import { formatInr, formatIstTime } from '@jaydev/i18n';

interface Props {
  orders: Order[];
  refreshing: boolean;
  onRefresh: () => void;
}

export const PaginatedOrdersList: React.FC<Props> = ({ orders, refreshing, onRefresh }) => {
  const [query, setQuery] = useState('');
  const [visiblePages, setVisiblePages] = useState(1);

  const paged = useMemo(
    () =>
      paginateAndFilter(
        orders,
        query,
        (o, q) => o.storeName.toLowerCase().includes(q) || o.storeAddress.toLowerCase().includes(q),
        1,
        visiblePages * DEFAULT_PAGE_SIZE
      ),
    [orders, query, visiblePages]
  );

  return (
    <View style={styles.container}>
      <TextInput
        value={query}
        onChangeText={(text) => { setQuery(text); setVisiblePages(1); }}
        placeholder="Search store name or town..."
        style={styles.search}
      />
      <FlashList
        data={paged.items}
        estimatedItemSize={96}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (paged.hasNextPage) setVisiblePages((p) => p + 1);
        }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.store}>{item.storeName}</Text>
            <Text style={styles.meta}>{formatIstTime(item.createdAt)} • {item.totalPacks} packs ({item.totalWeightKg} kg)</Text>
            <Text style={styles.total}>{formatInr(item.subtotalInr)}</Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  search: { borderWidth: 1, borderColor: '#DBC2B1', borderRadius: 12, padding: 12, marginVertical: 10, backgroundColor: '#FFFFFF' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#DBC2B1' },
  store: { fontSize: 15, fontWeight: '700', color: '#231A13' },
  meta: { fontSize: 12, color: '#554336', marginTop: 4 },
  total: { fontSize: 16, fontWeight: '800', color: '#8E4A00', marginTop: 6 },
});
