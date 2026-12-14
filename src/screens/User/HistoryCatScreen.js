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
  Modal,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../../api/firebase';

const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 48;
const LOGO_IMAGE = require('../../asset/logo.png');
const DEFAULT_CAT_IMG =
  'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=400';

const emptyCatForm = () => ({
  images: [null, null, null],
  name: '',
  age: '',
  breed: '',
  gender: '',
  unknown: false,
});

const formatAgeText = (age) => {
  if (!age) return 'อายุ -';
  const str = String(age).trim();
  return str.includes('ปี') ? str : `อายุ ${str} ปี`;
};

const formatBreedText = (breed) => {
  if (!breed) return 'สายพันธุ์ -';
  const str = String(breed).trim();
  return str.startsWith('สายพันธุ์') ? str : `สายพันธุ์ ${str}`;
};

const formatGenderText = (gender) => {
  if (!gender) return 'เพศ -';
  const str = String(gender).trim();
  return str.startsWith('เพศ') ? str : `เพศ ${str}`;
};

export default function HistoryCatScreen({ userId, selectedPet, onBack }) {
  const activeUid = userId || auth?.currentUser?.uid || null;
  const isCreateMode = !selectedPet;

  // โหมดเพิ่มแมว 3 ขั้นตอน: 1 = โปรไฟล์น้องแมว, 2 = ประวัติน้องแมวฝั่งพ่อ, 3 = ประวัติน้องแมวฝั่งแม่
  const [step, setStep] = useState(1);
  const [catForm, setCatForm] = useState(emptyCatForm);
  const [fatherForm, setFatherForm] = useState(emptyCatForm);
  const [motherForm, setMotherForm] = useState(emptyCatForm);

  // โหมดแก้ไขข้อมูลแมวที่มีอยู่แล้ว
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [currentPetData, setCurrentPetData] = useState(selectedPet || null);

  const [saving, setSaving] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('บันทึกโปรไฟล์แมวสำเร็จ');

  useEffect(() => {
    setCurrentPetData(selectedPet || null);
    setIsEditingExisting(false);
    setStep(1);
    setShowSuccessModal(false);

    if (selectedPet) {
      const mainImgs =
        Array.isArray(selectedPet.images) && selectedPet.images.length > 0
          ? [
              selectedPet.images[0] || null,
              selectedPet.images[1] || null,
              selectedPet.images[2] || null,
            ]
          : [selectedPet.imageUrl || null, null, null];

      const fImgs =
        Array.isArray(selectedPet.father?.images) && selectedPet.father.images.length > 0
          ? [
              selectedPet.father.images[0] || null,
              selectedPet.father.images[1] || null,
              selectedPet.father.images[2] || null,
            ]
          : [selectedPet.father?.imageUrl || null, null, null];

      const mImgs =
        Array.isArray(selectedPet.mother?.images) && selectedPet.mother.images.length > 0
          ? [
              selectedPet.mother.images[0] || null,
              selectedPet.mother.images[1] || null,
              selectedPet.mother.images[2] || null,
            ]
          : [selectedPet.mother?.imageUrl || null, null, null];

      setCatForm({
        images: mainImgs,
        name: selectedPet.name || '',
        age: selectedPet.age || '',
        breed: selectedPet.breed || '',
        gender: selectedPet.gender || '',
        unknown: false,
      });

      setFatherForm({
        images: fImgs,
        name: selectedPet.father?.name || '',
        age: selectedPet.father?.age || '',
        breed: selectedPet.father?.breed || '',
        gender: selectedPet.father?.gender || '',
        unknown: Boolean(selectedPet.father?.unknown),
      });

      setMotherForm({
        images: mImgs,
        name: selectedPet.mother?.name || '',
        age: selectedPet.mother?.age || '',
        breed: selectedPet.mother?.breed || '',
        gender: selectedPet.mother?.gender || '',
        unknown: Boolean(selectedPet.mother?.unknown),
      });
    } else {
      setCatForm(emptyCatForm());
      setFatherForm(emptyCatForm());
      setMotherForm(emptyCatForm());
    }
  }, [selectedPet]);

  const getActiveForm = () => {
    if (step === 1) return catForm;
    if (step === 2) return fatherForm;
    return motherForm;
  };

  const setActiveForm = (updater) => {
    if (step === 1) {
      setCatForm((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    } else if (step === 2) {
      setFatherForm((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    } else {
      setMotherForm((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    }
  };

  const handlePickSlotImage = async (slotIndex) => {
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
        setActiveForm((prev) => {
          const nextImages = [...(prev.images || [null, null, null])];
          nextImages[slotIndex] = uri;
          return { ...prev, images: nextImages, unknown: false };
        });
      }
    } catch (error) {
      console.warn('Pick cat image warning:', error);
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเลือกรูปภาพได้');
    }
  };

  const handleMarkUnknown = () => {
    setActiveForm((prev) => ({
      ...prev,
      unknown: !prev.unknown,
      name: !prev.unknown ? 'ไม่ทราบ' : '',
    }));
  };

  const handleNextStep = () => {
    if (step === 1 && !catForm.name.trim()) {
      Alert.alert('แจ้งเตือน', 'กรุณากรอกชื่อสัตว์เลี้ยงก่อนกดถัดไป');
      return;
    }
    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleBackAction = () => {
    if (isEditingExisting) {
      setIsEditingExisting(false);
      return;
    }
    if (isCreateMode && step > 1) {
      setStep((prev) => prev - 1);
      return;
    }
    if (typeof onBack === 'function') onBack();
  };

  const buildPetPayload = () => {
    const mainPhotos = (catForm.images || []).filter(Boolean);
    const fatherPhotos = (fatherForm.images || []).filter(Boolean);
    const motherPhotos = (motherForm.images || []).filter(Boolean);

    return {
      name: catForm.name.trim(),
      age: catForm.age.trim() || null,
      breed: catForm.breed.trim() || null,
      gender: catForm.gender.trim() || null,
      imageUrl: mainPhotos[0] || null,
      images: mainPhotos,
      father: {
        unknown: Boolean(fatherForm.unknown),
        name: fatherForm.unknown ? 'ไม่ทราบ' : fatherForm.name.trim() || null,
        age: fatherForm.age.trim() || null,
        breed: fatherForm.breed.trim() || null,
        gender: fatherForm.gender.trim() || null,
        imageUrl: fatherPhotos[0] || null,
        images: fatherPhotos,
      },
      mother: {
        unknown: Boolean(motherForm.unknown),
        name: motherForm.unknown ? 'ไม่ทราบ' : motherForm.name.trim() || null,
        age: motherForm.age.trim() || null,
        breed: motherForm.breed.trim() || null,
        gender: motherForm.gender.trim() || null,
        imageUrl: motherPhotos[0] || null,
        images: motherPhotos,
      },
    };
  };

  const handleSaveCreateCat = async () => {
    if (saving) return;
    if (!catForm.name.trim()) {
      Alert.alert('แจ้งเตือน', 'กรุณากรอกชื่อน้องแมว');
      setStep(1);
      return;
    }
    if (!activeUid) {
      Alert.alert('แจ้งเตือน', 'ไม่พบข้อมูลผู้ใช้งาน กรุณาเข้าสู่ระบบใหม่');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        ...buildPetPayload(),
        createdAt: serverTimestamp(),
      };
      await addDoc(collection(db, 'users', activeUid, 'pets'), payload);
      setSuccessMessage('บันทึกโปรไฟล์แมวสำเร็จ');
      setShowSuccessModal(true);
    } catch (error) {
      console.warn('Save cat profile error:', error?.code || error);
      Alert.alert('บันทึกไม่สำเร็จ', error.message || 'ไม่สามารถบันทึกโปรไฟล์แมวได้');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEditExistingCat = async () => {
    if (saving || !currentPetData?.id) return;
    if (!catForm.name.trim()) {
      Alert.alert('แจ้งเตือน', 'กรุณากรอกชื่อน้องแมว');
      return;
    }
    if (!activeUid) return;

    try {
      setSaving(true);
      const payload = {
        ...buildPetPayload(),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(doc(db, 'users', activeUid, 'pets', currentPetData.id), payload);
      setCurrentPetData((prev) => ({ ...prev, ...payload }));
      setIsEditingExisting(false);
      setSuccessMessage('บันทึกการแก้ไขประวัติแมวสำเร็จ');
      setShowSuccessModal(true);
    } catch (error) {
      console.warn('Update cat profile error:', error);
      Alert.alert('แก้ไขไม่สำเร็จ', 'ไม่สามารถบันทึกการแก้ไขได้');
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

  // หน้าดู "ประวัติแมว" (เมื่อกดดูแมวที่เพิ่มแล้ว)
  if (!isCreateMode && !isEditingExisting && currentPetData) {
    const motherData = currentPetData.mother || {};
    const fatherData = currentPetData.father || {};

    return (
      <View style={styles.screen}>
        <StatusBar backgroundColor="#FF83C6" barStyle="light-content" translucent />

        {/* แถบชมพูด้านบนพร้อมหัวข้อ "ประวัติแมว" และปุ่มย้อนกลับ */}
        <View style={styles.historyHeaderBar}>
          {renderPaw({ top: TOP_INSET - 16, left: 26, transform: [{ rotate: '-18deg' }] }, 26)}
          {renderPaw({ top: TOP_INSET + 6, left: 78, transform: [{ rotate: '14deg' }] }, 26)}
          {renderPaw({ top: TOP_INSET - 16, left: 132, transform: [{ rotate: '-12deg' }] }, 26)}
          {renderPaw({ top: TOP_INSET + 6, right: 94, transform: [{ rotate: '20deg' }] }, 26)}

          <Text style={styles.historyHeaderTitle}>ประวัติแมว</Text>

          <TouchableOpacity
            style={styles.historyBackCircle}
            onPress={handleBackAction}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.bodyScroll}
          contentContainerStyle={styles.historyBodyContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.historyWhiteCard}>
            {/* ข้อมูลน้องแมวหลัก */}
            <Image
              source={{ uri: currentPetData.imageUrl || DEFAULT_CAT_IMG }}
              style={styles.catPortrait}
              resizeMode="cover"
            />
            <Text style={styles.catMainName}>{currentPetData.name || 'ไม่ระบุชื่อ'}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>{formatAgeText(currentPetData.age)}</Text>
              <Text style={styles.metaText}>{formatBreedText(currentPetData.breed)}</Text>
              <Text style={styles.metaText}>{formatGenderText(currentPetData.gender)}</Text>
            </View>

            {/* ป้าย "ประวัติแม่" */}
            <View style={styles.lineageTag}>
              <Text style={styles.lineageTagText}>ประวัติแม่</Text>
            </View>
            <Image
              source={{ uri: motherData.imageUrl || DEFAULT_CAT_IMG }}
              style={styles.catPortrait}
              resizeMode="cover"
            />
            <Text style={styles.catMainName}>
              {motherData.unknown ? 'ไม่ทราบ' : motherData.name || 'ไม่ระบุชื่อ'}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>{formatAgeText(motherData.age)}</Text>
              <Text style={styles.metaText}>{formatBreedText(motherData.breed)}</Text>
              <Text style={styles.metaText}>{formatGenderText(motherData.gender)}</Text>
            </View>

            {/* ป้าย "ประวัติพ่อ" */}
            <View style={styles.lineageTag}>
              <Text style={styles.lineageTagText}>ประวัติพ่อ</Text>
            </View>
            <Image
              source={{ uri: fatherData.imageUrl || DEFAULT_CAT_IMG }}
              style={styles.catPortrait}
              resizeMode="cover"
            />
            <Text style={styles.catMainName}>
              {fatherData.unknown ? 'ไม่ทราบ' : fatherData.name || 'ไม่ระบุชื่อ'}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>{formatAgeText(fatherData.age)}</Text>
              <Text style={styles.metaText}>{formatBreedText(fatherData.breed)}</Text>
              <Text style={styles.metaText}>{formatGenderText(fatherData.gender)}</Text>
            </View>
          </View>
        </ScrollView>

        {/* แถบชมพูด้านล่างพร้อมปุ่ม "แก้ไข" */}
        <View style={styles.historyBottomBar}>
          <TouchableOpacity
            style={styles.editPillBtn}
            onPress={() => {
              setStep(1);
              setIsEditingExisting(true);
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.editPillText}>แก้ไข</Text>
          </TouchableOpacity>
        </View>

        <Modal
          visible={showSuccessModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowSuccessModal(false)}
        >
          <View style={styles.successBackdrop}>
            <View style={styles.successCard}>
              <Text style={styles.successTitle}>{successMessage}</Text>
              <TouchableOpacity
                style={styles.okBtn}
                onPress={() => setShowSuccessModal(false)}
                activeOpacity={0.85}
              >
                <Text style={styles.okBtnText}>ตกลง</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // โหมดเพิ่มแมว (3 สเต็ป) หรือแก้ไขแมวที่มีอยู่
  const activeForm = getActiveForm();
  const formHeading = isEditingExisting
    ? step === 1
      ? 'แก้ไขโปรไฟล์น้องแมว'
      : step === 2
      ? 'แก้ไขประวัติพ่อ'
      : 'แก้ไขประวัติแม่'
    : step === 1
    ? 'โปรไฟล์น้องแมว'
    : step === 2
    ? 'ประวัติน้องแมวฝั่งพ่อ'
    : 'ประวัติน้องแมวฝั่งแม่';

  return (
    <View style={styles.screen}>
      <StatusBar backgroundColor="#FF83C6" barStyle="light-content" translucent />

      <View style={styles.topBar}>
        {renderPaw({ top: TOP_INSET - 16, left: 28, transform: [{ rotate: '-18deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET + 6, left: 84, transform: [{ rotate: '14deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET - 16, left: 144, transform: [{ rotate: '-12deg' }] }, 26)}
        {renderPaw({ top: TOP_INSET + 6, left: 204, transform: [{ rotate: '20deg' }] }, 26)}
      </View>

      <ScrollView
        style={styles.bodyScroll}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.formCard}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => {
              if (isEditingExisting) {
                setIsEditingExisting(false);
              } else if (typeof onBack === 'function') {
                onBack();
              }
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={22} color="#1A1A1A" />
          </TouchableOpacity>

          <Image source={LOGO_IMAGE} style={styles.logoCircle} resizeMode="contain" />
          <Text style={styles.formTitle}>{formHeading}</Text>

          {step >= 2 && (
            <TouchableOpacity
              style={[styles.unknownBtn, activeForm.unknown && styles.unknownBtnActive]}
              onPress={handleMarkUnknown}
              activeOpacity={0.85}
            >
              <Text style={styles.unknownBtnText}>ไม่ทราบ</Text>
            </TouchableOpacity>
          )}

          <View style={styles.photoRow}>
            {[0, 1, 2].map((idx) => {
              const uri = activeForm.images?.[idx];
              return (
                <TouchableOpacity
                  key={idx}
                  style={styles.photoSlot}
                  onPress={() => handlePickSlotImage(idx)}
                  activeOpacity={0.8}
                >
                  {uri ? (
                    <Image source={{ uri }} style={styles.photoPreview} />
                  ) : (
                    <Ionicons name="add" size={38} color="#1A1A1A" />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            style={styles.inputPill}
            placeholder="ชื่อสัตว์เลี้ยง"
            placeholderTextColor="#B5B5B5"
            value={activeForm.name}
            onChangeText={(text) =>
              setActiveForm((prev) => ({ ...prev, name: text, unknown: false }))
            }
          />

          <TextInput
            style={styles.inputPill}
            placeholder="อายุ"
            placeholderTextColor="#B5B5B5"
            value={activeForm.age}
            onChangeText={(text) => setActiveForm((prev) => ({ ...prev, age: text }))}
          />

          <TextInput
            style={styles.inputPill}
            placeholder="สายพันธุ์"
            placeholderTextColor="#B5B5B5"
            value={activeForm.breed}
            onChangeText={(text) => setActiveForm((prev) => ({ ...prev, breed: text }))}
          />

          <TextInput
            style={styles.inputPill}
            placeholder="เพศ"
            placeholderTextColor="#B5B5B5"
            value={activeForm.gender}
            onChangeText={(text) => setActiveForm((prev) => ({ ...prev, gender: text }))}
          />

          {step < 3 ? (
            <TouchableOpacity
              style={styles.pinkBtn}
              onPress={handleNextStep}
              activeOpacity={0.85}
            >
              <Text style={styles.btnWhiteText}>ถัดไป</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.pinkBtn, saving && { opacity: 0.7 }]}
              onPress={isEditingExisting ? handleSaveEditExistingCat : handleSaveCreateCat}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.btnWhiteText}>บันทึก</Text>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.yellowBtn}
            onPress={handleBackAction}
            activeOpacity={0.85}
          >
            <Text style={styles.btnWhiteText}>ย้อนกลับ</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.bottomBar} />

      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowSuccessModal(false);
          if (isCreateMode && typeof onBack === 'function') onBack();
        }}
      >
        <View style={styles.successBackdrop}>
          <View style={styles.successCard}>
            <Text style={styles.successTitle}>{successMessage}</Text>
            <TouchableOpacity
              style={styles.okBtn}
              onPress={() => {
                setShowSuccessModal(false);
                if (isCreateMode && typeof onBack === 'function') onBack();
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.okBtnText}>ตกลง</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFCBEA',
  },
  topBar: {
    paddingTop: TOP_INSET,
    paddingBottom: 14,
    backgroundColor: '#FF83C6',
    position: 'relative',
    overflow: 'hidden',
  },
  historyHeaderBar: {
    paddingTop: TOP_INSET,
    paddingBottom: 14,
    paddingHorizontal: 18,
    backgroundColor: '#FF83C6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  historyHeaderTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1A1A1A',
    zIndex: 5,
  },
  historyBackCircle: {
    position: 'absolute',
    right: 18,
    bottom: 10,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF3BA',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  historyBodyContent: {
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 20,
  },
  historyWhiteCard: {
    backgroundColor: '#FFFFFF',
    paddingTop: 22,
    paddingBottom: 24,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  catPortrait: {
    width: 120,
    height: 120,
    backgroundColor: '#F2F2F2',
    marginBottom: 10,
  },
  catMainName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 6,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 18,
    gap: 6,
  },
  metaText: {
    fontSize: 13.5,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  lineageTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#F7E7A6',
    borderWidth: 1,
    borderColor: '#1A1A1A',
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 12,
  },
  lineageTagText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  historyBottomBar: {
    width: '100%',
    paddingVertical: 10,
    backgroundColor: '#FF83C6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPillBtn: {
    backgroundColor: '#FFF3BA',
    borderWidth: 1.3,
    borderColor: '#1A1A1A',
    borderRadius: 22,
    paddingHorizontal: 46,
    paddingVertical: 8,
  },
  editPillText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  bodyScroll: {
    flex: 1,
    backgroundColor: '#FFCBEA',
  },
  bodyContent: {
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingTop: 16,
    paddingBottom: 24,
    paddingHorizontal: 18,
    position: 'relative',
  },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  logoCircle: {
    alignSelf: 'center',
    width: 78,
    height: 78,
    borderRadius: 39,
    marginTop: 2,
    marginBottom: 8,
  },
  formTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FF7CC4',
    textAlign: 'center',
    marginBottom: 10,
  },
  unknownBtn: {
    alignSelf: 'flex-end',
    backgroundColor: '#F7E7A6',
    borderWidth: 1,
    borderColor: '#1A1A1A',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 10,
  },
  unknownBtnActive: {
    backgroundColor: '#FFD966',
  },
  unknownBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  photoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 20,
  },
  photoSlot: {
    flex: 1,
    aspectRatio: 1,
    borderWidth: 1.3,
    borderColor: '#1A1A1A',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  inputPill: {
    height: 44,
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    borderRadius: 22,
    paddingHorizontal: 18,
    fontSize: 14.5,
    color: '#1A1A1A',
    backgroundColor: '#FFFFFF',
    marginBottom: 14,
  },
  pinkBtn: {
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FF7EC4',
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  yellowBtn: {
    height: 46,
    borderRadius: 23,
    backgroundColor: '#F7DC6F',
    borderWidth: 1.2,
    borderColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnWhiteText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  bottomBar: {
    width: '100%',
    height: 44,
    backgroundColor: '#FF83C6',
  },
  successBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successCard: {
    width: '100%',
    maxWidth: 310,
    backgroundColor: '#FFCBEA',
    borderRadius: 22,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 18,
    textAlign: 'center',
  },
  okBtn: {
    backgroundColor: '#F7E7A6',
    borderWidth: 1.3,
    borderColor: '#1A1A1A',
    borderRadius: 16,
    paddingHorizontal: 28,
    paddingVertical: 7,
  },
  okBtnText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
});
