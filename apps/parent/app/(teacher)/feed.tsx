import { useState } from 'react';
import {
    View, Text, ScrollView, TouchableOpacity, TextInput,
    StyleSheet, Image, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { supabase, isSupabaseConfigured } from '../../src/lib/supabase';
import { useTeacherBatch } from '../../src/hooks/useTeacherBatch';
import { useAuth } from '../../src/hooks/useAuth';
import { Colors } from '../../src/lib/colors';

type PostType = 'photo' | 'meal' | 'nap' | 'activity' | 'note';

const TYPE_OPTIONS: { type: PostType; label: string; icon: string; color: string }[] = [
    { type: 'photo',    label: 'Photo',    icon: 'camera-outline',        color: Colors.blue },
    { type: 'activity', label: 'Activity', icon: 'book-outline',          color: Colors.sage },
    { type: 'meal',     label: 'Meal',     icon: 'restaurant-outline',    color: '#D97706' },
    { type: 'nap',      label: 'Nap',      icon: 'moon-outline',          color: '#7C3AED' },
    { type: 'note',     label: 'Note',     icon: 'document-text-outline', color: Colors.charcoal },
];

function todayISO() {
    return new Date().toISOString().split('T')[0];
}

export default function TeacherFeedScreen() {
    const { userProfile } = useAuth();
    const { students } = useTeacherBatch();

    const [postType, setPostType] = useState<PostType>('photo');
    const [caption, setCaption] = useState('');
    const [imageUri, setImageUri] = useState<string | null>(null);;
    const [imageBlob, setImageBlob] = useState<Blob | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [submitting, setSubmitting] = useState(false);

    const activeStudents = students.filter(s => s.status === 'active');

    const toggleStudent = (id: string) =>
        setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission needed', 'Please allow photo access to upload images.');
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'] as any,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.7,
        });
        if (!result.canceled && result.assets[0]) {
            const uri = result.assets[0].uri;
            setImageUri(uri);
            const response = await fetch(uri);
            setImageBlob(await response.blob());
        }
    };

    const takePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission needed', 'Please allow camera access to take photos.');
            return;
        }
        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.7,
        });
        if (!result.canceled && result.assets[0]) {
            const uri = result.assets[0].uri;
            setImageUri(uri);
            const response = await fetch(uri);
            setImageBlob(await response.blob());
        }
    };

    const handlePost = async () => {
        if (selectedIds.length === 0) {
            Alert.alert('Select students', 'Please select at least one student for this post.');
            return;
        }
        if (!isSupabaseConfigured) {
            Alert.alert('Not connected', 'Supabase is not configured.');
            return;
        }

        setSubmitting(true);
        try {
            let mediaUrl = '';
            if (imageBlob && postType === 'photo') {
                const fileName = `activity-posts/${Date.now()}.jpg`;
                const { error: uploadError } = await supabase.storage
                    .from('activity-posts')
                    .upload(fileName, imageBlob, { contentType: 'image/jpeg', upsert: false });
                if (uploadError) throw uploadError;
                const { data: urlData } = supabase.storage
                    .from('activity-posts')
                    .getPublicUrl(fileName);
                mediaUrl = urlData.publicUrl;
            }

            const { data: { user } } = await supabase.auth.getUser();
            const requiresApproval = userProfile?.permissions?.contentRequiresApproval ?? true;

            const rows = selectedIds.map(studentId => ({
                student_id:      studentId,
                date:            todayISO(),
                type:            postType,
                caption:         caption.trim(),
                media_url:       mediaUrl,
                posted_by:       user?.id ?? '',
                posted_by_name:  user?.user_metadata?.display_name ?? user?.email ?? 'Teacher',
                approval_status: requiresApproval ? 'pending' : 'approved',
                created_at:      new Date().toISOString(),
            }));

            const { error: insertError } = await supabase.from('activity_posts').insert(rows);
            if (insertError) throw insertError;

            // Reset form
            setCaption('');
            setImageUri(null);
            setImageBlob(null);
            setSelectedIds([]);
            Alert.alert(
                requiresApproval ? 'Submitted!' : 'Posted!',
                requiresApproval
                    ? 'Your post has been submitted for admin approval.'
                    : `Post shared with ${selectedIds.length} student${selectedIds.length !== 1 ? 's' : ''}.`
            );
        } catch (err) {
            console.error(err);
            Alert.alert('Error', 'Could not submit post. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const requiresApproval = userProfile?.permissions?.contentRequiresApproval ?? true;

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>New Post</Text>
                {requiresApproval && (
                    <View style={styles.approvalBadge}>
                        <Ionicons name="time-outline" size={12} color="#D97706" />
                        <Text style={styles.approvalText}>Requires approval</Text>
                    </View>
                )}
            </View>

            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                {/* Post type selector */}
                <Text style={styles.sectionLabel}>Type</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeRow}>
                    {TYPE_OPTIONS.map(opt => (
                        <TouchableOpacity
                            key={opt.type}
                            onPress={() => setPostType(opt.type)}
                            style={[
                                styles.typeChip,
                                postType === opt.type && { backgroundColor: opt.color, borderColor: opt.color },
                            ]}
                        >
                            <Ionicons
                                name={opt.icon as never}
                                size={15}
                                color={postType === opt.type ? Colors.white : opt.color}
                            />
                            <Text style={[
                                styles.typeLabel,
                                { color: postType === opt.type ? Colors.white : opt.color },
                            ]}>
                                {opt.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Photo picker (only for photo type) */}
                {postType === 'photo' && (
                    <>
                        <Text style={styles.sectionLabel}>Photo</Text>
                        {imageUri ? (
                            <View style={styles.imagePreviewWrap}>
                                <Image source={{ uri: imageUri }} style={styles.imagePreview} />
                                <TouchableOpacity onPress={() => { setImageUri(null); setImageBlob(null); }} style={styles.removeImage}>
                                    <Ionicons name="close" size={16} color={Colors.white} />
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <View style={styles.photoButtons}>
                                <TouchableOpacity style={styles.photoBtn} onPress={takePhoto}>
                                    <Ionicons name="camera" size={22} color={Colors.sage} />
                                    <Text style={styles.photoBtnText}>Camera</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.photoBtn} onPress={pickImage}>
                                    <Ionicons name="images" size={22} color={Colors.blue} />
                                    <Text style={styles.photoBtnText}>Gallery</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </>
                )}

                {/* Caption */}
                <Text style={styles.sectionLabel}>Caption</Text>
                <TextInput
                    value={caption}
                    onChangeText={setCaption}
                    placeholder="Add a note for parents…"
                    placeholderTextColor={Colors.charcoal + '30'}
                    multiline
                    style={styles.captionInput}
                />

                {/* Student selector */}
                <View style={styles.studentHeader}>
                    <Text style={styles.sectionLabel}>Students</Text>
                    <View style={styles.studentHeaderActions}>
                        <TouchableOpacity onPress={() => setSelectedIds(activeStudents.map(s => s.id))}>
                            <Text style={styles.selectAll}>All</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setSelectedIds([])}>
                            <Text style={styles.clearAll}>Clear</Text>
                        </TouchableOpacity>
                    </View>
                </View>
                <View style={styles.studentsGrid}>
                    {activeStudents.map(s => {
                        const selected = selectedIds.includes(s.id);
                        return (
                            <TouchableOpacity
                                key={s.id}
                                onPress={() => toggleStudent(s.id)}
                                style={[styles.studentChip, selected && styles.studentChipSelected]}
                            >
                                <Text style={[styles.studentChipText, selected && styles.studentChipTextSelected]}>
                                    {s.firstName}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Submit */}
                <TouchableOpacity
                    onPress={handlePost}
                    disabled={submitting || selectedIds.length === 0}
                    style={[styles.submitBtn, (submitting || selectedIds.length === 0) && styles.submitBtnDisabled]}
                >
                    {submitting
                        ? <ActivityIndicator color={Colors.white} size="small" />
                        : <Ionicons name={requiresApproval ? 'send-outline' : 'checkmark-circle-outline'} size={20} color={Colors.white} />
                    }
                    <Text style={styles.submitBtnText}>
                        {submitting
                            ? 'Posting…'
                            : requiresApproval
                                ? `Submit for Approval (${selectedIds.length})`
                                : `Post to ${selectedIds.length} student${selectedIds.length !== 1 ? 's' : ''}`
                        }
                    </Text>
                </TouchableOpacity>

                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.cream },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: Colors.white,
        borderBottomWidth: 1,
        borderBottomColor: Colors.charcoal + '08',
    },
    headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.charcoal, fontFamily: 'Poppins-Bold' },
    approvalBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#FEF3C7',
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderWidth: 1,
        borderColor: '#FDE68A',
    },
    approvalText: { fontSize: 11, fontWeight: '700', color: '#D97706' },

    scroll: { padding: 20, gap: 4 },

    sectionLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: Colors.charcoal + '50',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginTop: 16,
        marginBottom: 8,
    },

    typeRow: { marginHorizontal: -20, paddingHorizontal: 20 },
    typeChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: Colors.charcoal + '15',
        backgroundColor: Colors.white,
        marginRight: 8,
    },
    typeLabel: { fontSize: 13, fontWeight: '700' },

    imagePreviewWrap: { position: 'relative', borderRadius: 16, overflow: 'hidden' },
    imagePreview: { width: '100%', height: 200, borderRadius: 16 },
    removeImage: {
        position: 'absolute',
        top: 10, right: 10,
        backgroundColor: Colors.charcoal + '80',
        borderRadius: 20,
        padding: 6,
    },

    photoButtons: { flexDirection: 'row', gap: 12 },
    photoBtn: {
        flex: 1,
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        gap: 8,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: Colors.charcoal + '15',
    },
    photoBtnText: { fontSize: 13, fontWeight: '700', color: Colors.charcoal + '60' },

    captionInput: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 14,
        fontSize: 14,
        fontWeight: '500',
        color: Colors.charcoal,
        minHeight: 90,
        textAlignVertical: 'top',
        borderWidth: 1,
        borderColor: Colors.charcoal + '10',
    },

    studentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 8 },
    studentHeaderActions: { flexDirection: 'row', gap: 12 },
    selectAll: { fontSize: 12, fontWeight: '700', color: Colors.sage },
    clearAll:  { fontSize: 12, fontWeight: '700', color: Colors.charcoal + '40' },

    studentsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    studentChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: Colors.white,
        borderWidth: 1.5,
        borderColor: Colors.charcoal + '15',
    },
    studentChipSelected: { backgroundColor: Colors.charcoal, borderColor: Colors.charcoal },
    studentChipText:         { fontSize: 13, fontWeight: '700', color: Colors.charcoal + '60' },
    studentChipTextSelected: { color: Colors.white },

    submitBtn: {
        backgroundColor: Colors.sage,
        borderRadius: 18,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        marginTop: 20,
        shadowColor: Colors.sage,
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 4,
    },
    submitBtnDisabled: { opacity: 0.4 },
    submitBtnText: { fontSize: 15, fontWeight: '800', color: Colors.white },
});
