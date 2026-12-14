import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  Platform,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../api/firebase';

const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 48;
const DEFAULT_CAT_IMG =
  'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=400';

const EMPTY_PET = {
  name: '',
  age: '',
  breed: '',
  gender: '',
  imageUrl: DEFAULT_CAT_IMG,
  mother: { name: '', age: '', breed: '', gender: 'เพศเมีย', imageUrl: DEFAULT_CAT_IMG },
  father: { name: '', age: '', breed: '', gender: 'เพศผู้', imageUrl: DEFAULT_CAT_IMG },
};

export default function HistoryCatScreen({
  userId,
  petId,
  initialPet,
  isNew = false,
  onBack,
  onSaved,
}) {
  const activeUid = userId || auth?.currentUser?.uid || null;

  const [pet, setPet] = useState({
    ...EMPTY_PET,
    ...(initialPet || {}),
    mother: { ...EMPTY_PET.mother, ...(initialPet?.mother || {}) },
    father: { ...EMPTY_PET.father, ...(initialPet?.father || {}) },
  });
  const [isEditing, setIsEditing] = useState(Boolean(isNew));
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchPetDetail = async () => {
      if (!activeUid || !petId || initialPet) return;
      try {
        setLoading(true);
        const snap = await getDoc(doc(db, 'users', activeUid, 'pets', petId));
        if (snap.exists()) {
          const data = snap.data();
          setPet({
            ...EMPTY_PET,
            ...data,
            mother: { ...EMPTY_PET.mother, ...(data.mother || {}) },
            father: { ...EMPTY_PET.father, ...(data.father || {}) },
          });
        }
      } catch (error) {
        console.warn('Load pet history warning:', error?.message || error);
      } finally {
        setLoading(false);
      }
    };

    fetchPetDetail();
  }, [activeUid, petId, initialPet]);

  const pickImageFor = async (target) => {
    if (!isEditing) return;
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('แจ้งเตือน', 'กรุณาอนุญาตการเข้าถึงคลังรูปภาพ');
        return;
      }

      const mediaTypes = ImagePicker.MediaType
        ? [ImagePicker.MediaType.Images]
        : ImagePicker.MediaTypeOptions.Images;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.length > 0) {
        const uri = result.assets[0].uri;
        if (target === 'self') {
          setPet((prev) => ({ ...prev, imageUrl: uri }));
        } else if (target === 'mother') {
          setPet((prev) => ({ ...prev, mother: { ...prev.mother, imageUrl: uri } }));
        } else if (target === 'father') {
          setPet((prev) => ({ ...prev, father: { ...prev.father, imageUrl: uri } }));
        }
      }
    } catch (error) {
      console.warn('Pick cat image warning:', error);
    }
  };

  const handleSavePet = async () => {
    if (saving) return;
    if (!pet.name.trim()) {
      Alert.alert('แจ้งเตือน', 'กรุณากรอกชื่อแมว');
      return;
    }
    if (!activeUid) {
      Alert.alert('แจ้งเตือน', 'ไม่พบข้อมูลผู้ใช้งาน');
      return;
    }

    try {
      setSaving(true);
      const targetDocId = petId || pet.id || `pet-${Date.now()}`;
      const payload = {
        ...pet,
        name: pet.name.trim(),
        age: String(pet.age || '').trim(),
        breed: String(pet.breed || '').trim(),
        gender: String(pet.gender || '').trim(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'users', activeUid, 'pets', targetDocId), payload, {
        merge: true,
      });

      setIsEditing(false);
      const savedItem = { id: targetDocId, ...payload };
      Alert.alert('สำเร็จ', 'บันทึกประวัติแมวเรียบร้อยแล้ว', [
        {
          text: 'ตกลง',
          onPress: () => {
            if (typeof onSaved === 'function') {
              onSaved(savedItem);
            } else if (typeof onBack === 'function') {
              onBack();
            }
          },
        },
      ]);
    } catch (error) {
      console.warn('Save pet warning:', error?.code || error);
      Alert.alert('บันทึกไม่สำเร็จ', error.message || 'ไม่สามารถบันทึกประวัติแมวได้');
    } finally {
      setSaving(false);
    }
  };

  const renderPaw = (style, size = 24) => (
    <MaterialCommunityIcons
      name="paw"
      size={size}
      color="rgba(255, 255, 255, 0.35)"
      style={[{ position: 'absolute' }, style]}
      pointerEvents="none"
    />
  );

  const renderMetaRow = (obj, onChangeField, isParent = false) => {
    if (!isEditing) {
      return (
        <View style={styles.metaLine}>
          <Text style={styles.metaText}>
            {obj.age ? (isParent ? `อายุ ${obj.age} ปี` : `${obj.age} ปี`) : 'ไม่ระบุอายุ'}
          </Text>
          <Text style={styles.metaText}>
            {obj.breed ? (isParent ? `สายพันธุ์ ${obj.breed}` : obj.breed) : 'ไม่ระบุสายพันธุ์'}
          </Text>
          <Text style={styles.metaText}>
            {obj.gender ? (isParent ? `เพศ ${obj.gender}` : obj.gender) : 'ไม่ระบุเพศ'}
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.editMetaGrid}>
        <TextInput
          style={styles.smallInput}
          placeholder="อายุ (เช่น 3)"
          keyboardType="numeric"
          value={obj.age}
          onChangeText={(v) => onChangeField('age', v)}
        />
        <TextInput
          style={styles.smallInput}
          placeholder="สายพันธุ์"
          value={obj.breed}
          onChangeText={(v) => onChangeField('breed', v)}
        />
        <TextInput
          style={styles.smallInput}
          placeholder="เพศ (ผู้/เมีย)"
          value={obj.gender}
          onChangeText={(v) => onChangeField('gender', v)}
        />
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar backgroundColor="#FF83C6" barStyle="light-content" translucent />

      {/* Header */}
      <View style={styles.topBar}>
        {renderPaw({ top: TOP_INSET - 14, left: 20, transform: [{ rotate: '-18deg' }] }, 24)}
        {renderPaw({ top: TOP_INSET + 6, left: 68, transform: [{ rotate: '14deg' }] }, 24)}
        {renderPaw({ top: TOP_INSET - 16, left: 122, transform: [{ rotate: '-12deg' }] }, 24)}
        {renderPaw({ top: TOP_INSET + 6, right: 92, transform: [{ rotate: '18deg' }] }, 24)}

        <View style={{ width: 38 }} />
        <Text style={styles.headerTitle}>ประวัติแมว</Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={onBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.bodyScroll}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
      >
        {loading ? (
          <ActivityIndicator size="large" color="#FF83C6" style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.whiteSheet}>
            {/* รูปและข้อมูลแมวหลัก */}
            <TouchableOpacity
              onPress={() => pickImageFor('self')}
              disabled={!isEditing}
              activeOpacity={0.85}
            >
              <Image
                source={{ uri: pet.imageUrl || DEFAULT_CAT_IMG }}
                style={styles.catPhoto}
              />
            </TouchableOpacity>

            {isEditing ? (
              <TextInput
                style={styles.nameInput}
                placeholder="ชื่อแมว เช่น สโนว์"
                value={pet.name}
                onChangeText={(v) => setPet((prev) => ({ ...prev, name: v }))}
              />
            ) : (
              <Text style={styles.catName}>{pet.name || 'ไม่ระบุชื่อ'}</Text>
            )}

            {renderMetaRow(pet, (field, val) =>
              setPet((prev) => ({ ...prev, [field]: val }))
            )}

            {/* ประวัติแม่ */}
            <View style={styles.sectionBadge}>
              <Text style={styles.sectionBadgeText}>ประวัติแม่</Text>
            </View>

            <TouchableOpacity
              onPress={() => pickImageFor('mother')}
              disabled={!isEditing}
              activeOpacity={0.85}
            >
              <Image
                source={{ uri: pet.mother?.imageUrl || DEFAULT_CAT_IMG }}
                style={styles.parentPhoto}
              />
            </TouchableOpacity>

            {isEditing ? (
              <TextInput
                style={styles.nameInput}
                placeholder="ชื่อแม่แมว เช่น ไอวี่"
                value={pet.mother?.name || ''}
                onChangeText={(v) =>
                  setPet((prev) => ({ ...prev, mother: { ...prev.mother, name: v } }))
                }
              />
            ) : (
              <Text style={styles.parentName}>{pet.mother?.name || 'ไม่ระบุชื่อแม่'}</Text>
            )}

            {renderMetaRow(
              pet.mother || EMPTY_PET.mother,
              (field, val) =>
                setPet((prev) => ({
                  ...prev,
                  mother: { ...prev.mother, [field]: val },
                })),
              true
            )}

            {/* ประวัติพ่อ */}
            <View style={styles.sectionBadge}>
              <Text style={styles.sectionBadgeText}>ประวัติพ่อ</Text>
            </View>

            <TouchableOpacity
              onPress={() => pickImageFor('father')}
              disabled={!isEditing}
              activeOpacity={0.85}
            >
              <Image
                source={{ uri: pet.father?.imageUrl || DEFAULT_CAT_IMG }}
                style={styles.parentPhoto}
              />
            </TouchableOpacity>

            {isEditing ? (
              <TextInput
                style={styles.nameInput}
                placeholder="ชื่อพ่อแมว เช่น หิมะ"
                value={pet.father?.name || ''}
                onChangeText={(v) =>
                  setPet((prev) => ({ ...prev, father: { ...prev.father, name: v } }))
                }
              />
            ) : (
              <Text style={styles.parentName}>{pet.father?.name || 'ไม่ระบุชื่อพ่อ'}</Text>
            )}

            {renderMetaRow(
              pet.father || EMPTY_PET.father,
              (field, val) =>
                setPet((prev) => ({
                  ...prev,
                  father: { ...prev.father, [field]: val },
                })),
              true
            )}
          </View>
        )}
      </ScrollView>

      {/* แถบชมพูด้านล่างพร้อมปุ่ม แก้ไข / บันทึก */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.editBtn, saving && { opacity: 0.7 }]}
          onPress={isEditing ? handleSavePet : () => setIsEditing(true)}
          disabled={saving}
          activeOpacity={0.85}
        >
          <Text style={styles.editBtnText}>
            {saving ? 'กำลังบันทึก...' : isEditing ? 'บันทึก' : 'แก้ไข'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFCBEA' },
  topBar: {
    paddingTop: TOP_INSET,
    paddingBottom: 14,
    paddingHorizontal: 18,
    backgroundColor: '#FF83C6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#1A1A1A', zIndex: 5 },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF3BA',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  bodyScroll: { flex: 1, backgroundColor: '#FFCBEA' },
  bodyContent: { padding: 16, paddingBottom: 24 },
  whiteSheet: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  catPhoto: {
    width: 128,
    height: 128,
    borderRadius: 6,
    marginBottom: 10,
    backgroundColor: '#F3F3F3',
  },
  parentPhoto: {
    width: 112,
    height: 112,
    borderRadius: 6,
    marginBottom: 8,
    backgroundColor: '#F3F3F3',
  },
  catName: { fontSize: 18, fontWeight: 'bold', color: '#1A1A1A', marginBottom: 6 },
  parentName: { fontSize: 16, fontWeight: 'bold', color: '#1A1A1A', marginBottom: 6 },
  nameInput: {
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 15,
    fontWeight: 'bold',
    width: '75%',
    textAlign: 'center',
    marginBottom: 8,
  },
  metaLine: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 14,
  },
  metaText: { fontSize: 13.5, color: '#222222' },
  editMetaGrid: {
    width: '100%',
    gap: 8,
    marginBottom: 14,
  },
  smallInput: {
    borderWidth: 1,
    borderColor: '#1A1A1A',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  sectionBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F7E7A6',
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 6,
    marginBottom: 12,
  },
  sectionBadgeText: { fontSize: 13.5, fontWeight: 'bold', color: '#1A1A1A' },
  bottomBar: {
    backgroundColor: '#FF83C6',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtn: {
    backgroundColor: '#F7E7A6',
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    borderRadius: 20,
    paddingHorizontal: 44,
    paddingVertical: 9,
  },
  editBtnText: { fontSize: 15, fontWeight: 'bold', color: '#1A1A1A' },
});