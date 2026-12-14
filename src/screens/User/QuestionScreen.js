import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { COLORS } from '../../styles/colors';
import { auth, db, updateUserProfile } from '../../api/firebase';

export default function QuestionScreen({
  route,
  userId: propUserId,
  mode = 'register', // 'register' | 'profile'
  onBack,
  onNavigateToLogin,
  onSaveSuccess,
}) {
  const isProfileMode = mode === 'profile';

  const [answers, setAnswers] = useState({
    q1: '',
    q2: '',
    q3: '',
    q4: '',
    q5: '',
    q6: '',
    q7: '',
  });
  // ถ้าเปิดจากหน้าโปรไฟล์ เริ่มต้นให้เป็นโหมดอ่านอย่างเดียว (isEditing = false)
  const [isEditing, setIsEditing] = useState(!isProfileMode);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const targetUid = propUserId || route?.params?.userId || auth.currentUser?.uid;

  useEffect(() => {
    setIsEditing(!isProfileMode);
  }, [isProfileMode]);

  useEffect(() => {
    const loadSavedAnswers = async () => {
      if (!targetUid) return;
      try {
        setLoading(true);
        const snap = await getDoc(doc(db, 'users', targetUid));
        if (snap.exists()) {
          const data = snap.data();
          if (data.readinessAnswers) {
            setAnswers((prev) => ({
              ...prev,
              ...data.readinessAnswers,
            }));
          }
        }
      } catch (error) {
        console.warn('Load readiness answers warning:', error?.message || error);
      } finally {
        setLoading(false);
      }
    };

    loadSavedAnswers();
  }, [targetUid]);

  const handleInputChange = (key, value) => {
    if (!isEditing) return;
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (saving) return;

    const isEmpty = Object.values(answers).some((val) => !String(val || '').trim());
    if (isEmpty) {
      Alert.alert('แจ้งเตือน', 'กรุณาตอบแบบสอบถามให้ครบทุกข้อก่อนยืนยัน');
      return;
    }

    try {
      setSaving(true);

      if (targetUid) {
        await updateUserProfile(targetUid, {
          readinessAnswers: answers,
          hasCompletedQuestionnaire: true,
        });
      }

      if (isProfileMode) {
        setIsEditing(false);
        Alert.alert('สำเร็จ', 'บันทึกคำตอบเรียบร้อยแล้ว', [
          {
            text: 'ตกลง',
            onPress: () => {
              if (typeof onSaveSuccess === 'function') {
                onSaveSuccess();
              } else if (typeof onBack === 'function') {
                onBack();
              }
            },
          },
        ]);
      } else {
        setShowSuccessModal(true);
      }
    } catch (error) {
      console.warn('Save Question Answers Error:', error);
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถบันทึกคำตอบได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSaving(false);
    }
  };

  const questions = [
    { key: 'q1', label: 'ข้อที่ 1 เงินเดือนเท่าไหร่' },
    { key: 'q2', label: 'ข้อที่ 2 อาศัยอยู่ไหน เช่น บ้าน,คอนโด,หอพัก' },
    { key: 'q3', label: 'ข้อที่ 3 และถ้าเป็นคอนโดหรือหอพักสามารถเลี้ยงสัตว์ได้หรือไม่\n(โปรดแนบเอกสารที่แสดงว่าท่านเลี้ยงได้)' },
    { key: 'q4', label: 'ข้อที่ 4 เลี้ยงแมวระบบปิดได้ใช่หรือไม่' },
    { key: 'q5', label: 'ข้อที่ 5 สามารถพาแมวไปหาสัตวแพทย์เมื่อป่วยได้ใช่หรือไม่\n*ถ้าไม่ได้โปรดระบุเหตุผล' },
    { key: 'q6', label: 'ข้อที่ 6 คนที่บ้านยินยอมให้เลี้ยงกันหมดทุกคนใช่หรือไม่' },
    { key: 'q7', label: 'ข้อที่ 7 ทางบ้านได้เลี้ยงแมวหรือไม่ แล้วมีแมวกี่ตัว' },
  ];

  return (
    <View style={styles.container}>
      {/* ส่วนหัว: ถ้ามาจากหน้าโปรไฟล์แสดงปุ่มกากบาท (✕) กดปิดได้ทันที */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.closeButton} onPress={onBack}>
          <Text style={styles.closeText}>{isProfileMode ? '✕' : '←'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        {/* แถบหัวข้อแบบสอบถาม */}
        <View style={styles.titleBanner}>
          <Text style={styles.bannerText}>แบบสอบถามความพร้อมเลี้ยง</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#FF83C6" style={{ marginTop: 40 }} />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} style={{ width: '100%' }}>
            {questions.map((q) => (
              <View key={q.key} style={styles.questionBlock}>
                <Text style={styles.questionLabel}>{q.label}</Text>
                <TextInput
                  style={[styles.input, !isEditing && styles.inputReadOnly]}
                  placeholder="ใส่คำตอบ"
                  placeholderTextColor="#997D93"
                  value={answers[q.key]}
                  editable={isEditing}
                  onChangeText={(text) => handleInputChange(q.key, text)}
                />
              </View>
            ))}

            {/* ปุ่มด้านล่าง: ถ้าอยู่ในโหมดดูจากโปรไฟล์ให้แสดงปุ่ม "แก้ไขคำตอบ" ก่อน */}
            {isProfileMode && !isEditing ? (
              <TouchableOpacity
                style={styles.btnEdit}
                onPress={() => setIsEditing(true)}
              >
                <Text style={styles.btnSubmitText}>แก้ไขคำตอบ</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.btnSubmit, saving && { opacity: 0.7 }]}
                onPress={handleSubmit}
                disabled={saving}
              >
                <Text style={styles.btnSubmitText}>
                  {saving
                    ? 'กำลังบันทึก...'
                    : isProfileMode
                      ? 'บันทึกคำตอบ'
                      : 'กดยืนยันคำตอบ'}
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        )}
      </View>

      {/* Popup Register Complete (แสดงเฉพาะตอนสมัครสมาชิก) */}
      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>ลงทะเบียนสำเร็จ</Text>
            <Text style={styles.modalSubtitle}>โปรดเข้าสู่ระบบ</Text>

            <TouchableOpacity
              style={styles.btnConfirm}
              onPress={() => {
                setShowSuccessModal(false);
                if (onNavigateToLogin) onNavigateToLogin();
              }}
            >
              <Text style={styles.btnConfirmText}>ตกลง</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPink || '#FFD2EC',
    paddingHorizontal: 16,
    paddingTop: 40,
    paddingBottom: 16,
  },
  headerRow: {
    width: '100%',
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF2B2',
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: { fontSize: 17, fontWeight: 'bold', color: '#1A1A1A' },
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    borderColor: '#1A1A1A',
    alignItems: 'center',
  },
  titleBanner: {
    backgroundColor: '#FFF2B2',
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
  },
  bannerText: { fontSize: 16, fontWeight: 'bold', color: '#000' },
  questionBlock: { marginBottom: 12, width: '100%' },
  questionLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  input: {
    width: '100%',
    backgroundColor: '#FFF',
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: '#1A1A1A',
  },
  inputReadOnly: {
    backgroundColor: '#F7F7F7',
    color: '#333333',
  },
  btnEdit: {
    backgroundColor: '#FFF2B2',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
    width: '80%',
    alignSelf: 'center',
  },
  btnSubmit: {
    backgroundColor: '#B8F3B8',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
    width: '80%',
    alignSelf: 'center',
  },
  btnSubmitText: { fontSize: 16, fontWeight: 'bold', color: '#000' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFD2EC',
    borderRadius: 20,
    padding: 24,
    width: '85%',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#1A1A1A',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  modalSubtitle: { fontSize: 14, color: '#555', marginBottom: 20 },
  btnConfirm: {
    backgroundColor: '#FFF2B2',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 32,
  },
  btnConfirmText: { fontSize: 16, fontWeight: 'bold' },
});