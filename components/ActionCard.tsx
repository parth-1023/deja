import { View, Text, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native'
import * as Contacts from 'expo-contacts'
import * as Calendar from 'expo-calendar/legacy'
import { ActionCard as ActionCardType } from '../lib/types'

const CONFIG = {
  BuyTickets: { color: '#8FB7E0', icon: '🎟', label: 'BUY_TICKETS' },    // Sky Blue
  BestPrice: { color: '#9FD4BE', icon: '💰', label: 'BEST_PRICE' },     // Mint
  AddToCalendar: { color: '#E5B59C', icon: '📅', label: 'ADD_TO_CAL' }, // Peach
  GetDirections: { color: '#B8A8E0', icon: '📍', label: 'DIRECTIONS' }, // Lavender
  SaveContact: { color: '#EC4899', icon: '👤', label: 'SAVE_CONTACT' },
  PlanTrip: { color: '#F5C77E', icon: '✈️', label: 'PLAN_TRIP' },        // Amber
} as const

interface Props {
  card: ActionCardType
}

export function ActionCard({ card }: Props) {
  const cfg = CONFIG[card.type] || { color: '#8A8576', icon: '⚡', label: 'INTENT' }

  async function handlePress() {
    try {
      switch (card.type) {
        case 'BuyTickets':
        case 'BestPrice':
          if (card.url) {
            await Linking.openURL(card.url)
          } else {
            Alert.alert('No URL available', 'This action card does not contain a destination URL.')
          }
          break
        case 'GetDirections': {
          const query = encodeURIComponent(card.address || card.title)
          const url = `maps://?q=${query}`
          const webUrl = `https://maps.google.com/?q=${query}`
          const supported = await Linking.canOpenURL(url)
          if (supported) {
            await Linking.openURL(url)
          } else {
            await Linking.openURL(webUrl)
          }
          break
        }
        case 'AddToCalendar':
          if (card.date) {
            const time = new Date(card.date).getTime()
            await Linking.openURL(`calshow:${time / 1000}`)
          } else {
            Alert.alert('No date available', 'This calendar action card has no date specified.')
          }
          break
        case 'PlanTrip': {
          const itinerary = card.subtitle || 'No itinerary generated.'
          const { status } = await Calendar.requestCalendarPermissionsAsync()
          if (status !== 'granted') {
            Alert.alert('Permission required', 'Allow calendar access in Settings to add this trip.')
            return
          }

          const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)
          const writable = calendars.find((c) => c.allowsModifications && c.source?.name === 'Default')
            || calendars.find((c) => c.allowsModifications)
          if (!writable) {
            Alert.alert('No writable calendar', 'No calendar on this device accepts new events.')
            return
          }

          // Parse itinerary into per-day entries: each non-empty line = one day
          const days = itinerary.split('\n').map((l) => l.trim()).filter(Boolean)
          const start = card.date ? new Date(card.date) : new Date(Date.now() + 7 * 86400000)
          if (isNaN(start.getTime())) start.setTime(Date.now() + 7 * 86400000)
          // If model returned a past date, push it to next Saturday
          const now = new Date()
          if (start.getTime() < now.getTime()) {
            const daysUntilSat = (6 - now.getDay() + 7) % 7 || 7
            start.setTime(now.getTime() + daysUntilSat * 86400000)
            start.setHours(0, 0, 0, 0)
          }

          let created = 0
          let firstEventStart: Date | null = null
          for (let i = 0; i < days.length; i++) {
            const eventDate = new Date(start)
            eventDate.setDate(start.getDate() + i)
            const dayStart = new Date(eventDate)
            dayStart.setHours(9, 0, 0, 0)
            const dayEnd = new Date(eventDate)
            dayEnd.setHours(18, 0, 0, 0)
            await Calendar.createEventAsync(writable.id, {
              title: `${card.title} – ${days[i].slice(0, 60)}`,
              notes: days[i],
              startDate: dayStart,
              endDate: dayEnd,
            })
            if (!firstEventStart) firstEventStart = dayStart
            created++
          }

          const fmt = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
          const lastDay = new Date(start)
          lastDay.setDate(start.getDate() + created - 1)
          const rangeText = created === 1 ? fmt(start) : `${fmt(start)} → ${fmt(lastDay)}`
          Alert.alert(
            'Trip added to Calendar',
            `${created} event${created === 1 ? '' : 's'} created\n${rangeText}\nCalendar: ${writable.title}`,
            [
              { text: 'OK', style: 'cancel' },
              {
                text: 'Open Calendar',
                onPress: () => {
                  if (firstEventStart) {
                    const seconds = Math.floor(firstEventStart.getTime() / 1000)
                    Linking.openURL(`calshow:${seconds}`).catch(() => {})
                  }
                },
              },
            ],
          )
          break
        }
        case 'SaveContact': {
          const { status } = await Contacts.requestPermissionsAsync()
          if (status !== 'granted') {
            Alert.alert('Permission required', 'Allow contact access in Settings')
            return
          }
          await Contacts.addContactAsync({
            [Contacts.Fields.FirstName]: card.name || card.title,
            [Contacts.Fields.PhoneNumbers]: card.phone ? [{ number: card.phone, label: 'mobile' }] : [],
            [Contacts.Fields.Emails]: card.email ? [{ email: card.email, label: 'work' }] : [],
          } as any)
          Alert.alert('Saved!', `${card.name || card.title} added to your contacts.`)
          break
        }
      }
    } catch (e: any) {
      Alert.alert('Action Failed', e.message)
    }
  }

  return (
    <View style={[s.card, { borderLeftColor: cfg.color }]}>
      {/* Header Info */}
      <View style={s.header}>
        <Text style={s.icon}>{cfg.icon}</Text>
        <View style={s.typeBadge}>
          <Text style={[s.typeText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>

      {/* Main Content */}
      <Text style={s.title}>{card.title}</Text>
      
      {card.subtitle && (
        <Text style={s.subtitle}>{card.subtitle}</Text>
      )}

      {/* Grid Specs (price/address/venue) */}
      {(card.price || card.venue || card.address) && (
        <View style={s.specsGrid}>
          {card.price && (
            <View style={s.specItem}>
              <Text style={s.specLabel}>VAL</Text>
              <Text style={s.specValue}>{card.price}</Text>
            </View>
          )}
          {card.venue && (
            <View style={s.specItem}>
              <Text style={s.specLabel}>LOC</Text>
              <Text style={s.specValue}>{card.venue}</Text>
            </View>
          )}
          {card.address && (
            <View style={s.specItem}>
              <Text style={s.specLabel}>ADDR</Text>
              <Text style={s.specValue} numberOfLines={1}>{card.address}</Text>
            </View>
          )}
        </View>
      )}

      {/* Monospace Divider */}
      <Text style={s.dots}>....................................................</Text>

      {/* Execute Button */}
      <TouchableOpacity
        style={[s.btn, { backgroundColor: cfg.color }]}
        activeOpacity={0.8}
        onPress={handlePress}
      >
        <Text style={s.btnText}>[ EXECUTE_ACTION ]</Text>
      </TouchableOpacity>
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    backgroundColor: '#1A1F30', // INK Dusk navy
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#A8AFC0',
    borderLeftWidth: 5,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  icon: {
    fontSize: 20,
  },
  typeBadge: {
    backgroundColor: 'rgba(26, 31, 48, 0.5)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 0.5,
    borderColor: '#A8AFC0',
  },
  typeText: {
    fontFamily: 'Courier',
    fontSize: 9,
    fontWeight: '700',
  },
  title: {
    fontSize: 22,
    fontStyle: 'italic',
    color: '#EFEBE2', // PAPER
    fontWeight: '400',
    marginBottom: 4,
  },
  subtitle: {
    color: '#A8AFC0', // MID2
    fontSize: 14,
    marginBottom: 12,
  },
  specsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  specItem: {
    backgroundColor: 'rgba(239, 235, 226, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: '#8A8576',
    flexDirection: 'row',
    gap: 6,
  },
  specLabel: {
    fontFamily: 'Courier',
    fontSize: 10,
    color: '#8A8576',
    fontWeight: '700',
  },
  specValue: {
    fontFamily: 'Courier',
    fontSize: 10,
    color: '#EFEBE2',
    fontWeight: '600',
  },
  dots: {
    color: '#8A8576',
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 1,
  },
  btn: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnText: {
    color: '#1A1F30', // Contrast dark INK
    fontFamily: 'Courier',
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.5,
  },
})
