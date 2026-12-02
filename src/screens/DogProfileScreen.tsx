import { supabase } from "../lib/supabase.ts";
import type {
  ActivityLevel,
  CareEvent,
  Dog,
  DogSex,
  DogSize,
  EventComment,
  EventReaction,
  HouseholdMember,
  TrainingStage,
  WeightLog,
} from "../types/core.ts";
import { useEffect, useMemo, useState } from "react";
import getTimeAgo from "../lib/utils.ts";
import { EVENT_COLOURS, EVENT_DISPLAY } from "../lib/eventMeta.ts";
import { validateImageFile } from "../lib/imageValidation.ts";
import {
  buildDogExportCsv,
  dogExportFilename,
} from "../lib/dogExport.ts";
import EditEventModal from "../components/EditEventModal.tsx";
import ConfirmDialog from "../components/ConfirmDialog.tsx";
import Modal from "../components/Modal.tsx";
import EventReactions from "../components/EventReactions.tsx";
import BreedCombobox from "../components/BreedCombobox.tsx";
import { ageYearsFromDateOfBirth, dogAgeLabel } from "../lib/dogProfile.ts";
import { summarizePotty } from "../lib/pottyTraining.ts";
import { buildHealthBaseline } from "../lib/healthBaseline.ts";
import { recordInsightFeedback } from "../lib/insightFeedbackApi.ts";
import { isDemoDog, resetDemoData } from "../lib/demoData.ts";
import PottyDashboard from "../components/PottyDashboard.tsx";
import HealthInsights from "../components/HealthInsights.tsx";
import { DownloadIcon, PencilIcon, TrashIcon } from "../components/Icons.tsx";

type DogProfileScreenProps = {
  dog: Dog;
  events: CareEvent[];
  weightLogs: WeightLog[];
  onSave: () => void;
  onDeleteEvent: (eventId: string) => void;
  onDeleteDog: (dogId: string) => void;
  householdId: string;
  userIdInDB: string;
  isOwner: boolean;
  reactions: EventReaction[];
  comments: EventComment[];
  members: HouseholdMember[];
  onWeightLogged: () => void;
  onToggleReaction: (eventId: string, emoji: string) => void;
  onAddComment: (eventId: string, body: string) => void;
  onDeleteComment: (commentId: string) => void;
};

export default function DogProfileScreen(props: DogProfileScreenProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(props.dog.dogName);
  const [editedBreed, setEditedBreed] = useState(props.dog.breed ?? "");
  const [editedBreedId, setEditedBreedId] = useState<string | undefined>(
    props.dog.breedId,
  );
  const [editedSex, setEditedSex] = useState<DogSex>(
    props.dog.sex ?? "unknown",
  );
  const [editedNeutered, setEditedNeutered] = useState(
    Boolean(props.dog.neutered),
  );
  const [editedDateOfBirth, setEditedDateOfBirth] = useState(
    props.dog.dateOfBirth ?? "",
  );
  const [editedAge, setEditedAge] = useState<number | "">(props.dog.age ?? "");
  const [editedWeight, setEditedWeight] = useState<number | "">(
    props.dog.weight ?? "",
  );
  const [editedAdultWeight, setEditedAdultWeight] = useState<number | "">(
    props.dog.adultWeightKg ?? "",
  );
  const [editedSize, setEditedSize] = useState<DogSize | "">(
    props.dog.sizeCategory ?? "",
  );
  const [editedActivity, setEditedActivity] = useState<ActivityLevel | "">(
    props.dog.activityLevel ?? "",
  );
  const [editedTrainingStage, setEditedTrainingStage] = useState<
    TrainingStage | ""
  >(props.dog.trainingStage ?? "");
  const [editedCoatType, setEditedCoatType] = useState(
    props.dog.coatType ?? "",
  );
  const [editedFoodType, setEditedFoodType] = useState(
    props.dog.foodType ?? "",
  );
  const [editedFeedingSchedule, setEditedFeedingSchedule] = useState(
    props.dog.feedingSchedule ?? "",
  );
  const [editedAllergies, setEditedAllergies] = useState(
    props.dog.allergies ?? "",
  );
  const [editedMedications, setEditedMedications] = useState(
    props.dog.medications ?? "",
  );
  const [editedMedicalNotes, setEditedMedicalNotes] = useState(
    props.dog.medicalNotes ?? "",
  );
  const [editedTemperament, setEditedTemperament] = useState(
    props.dog.temperamentNotes ?? "",
  );

  const [newDogImageFile, setNewDogImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [visibleEvents, setVisibleEvents] = useState(10);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<
    string | null
  >(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [weightInput, setWeightInput] = useState("");
  const [weightError, setWeightError] = useState<string | null>(null);
  const [weightPending, setWeightPending] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [resettingDemo, setResettingDemo] = useState(false);
  const [confirmResetDemo, setConfirmResetDemo] = useState(false);
  const [profileTab, setProfileTab] = useState<
    "overview" | "history" | "weight"
  >("overview");

  const sortedEvents = useMemo(
    () =>
      [...props.events].sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      ),
    [props.events],
  );

  const editingEvent =
    sortedEvents.find((event) => event.id === editingEventId) ?? null;

  const sortedWeights = useMemo(
    () =>
      [...props.weightLogs].sort(
        (a, b) =>
          new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
      ),
    [props.weightLogs],
  );

  const latestWeight = sortedWeights[0]?.weight ?? props.dog.weight;
  const ageLabel = dogAgeLabel(props.dog);
  const healthBaseline = useMemo(
    () => buildHealthBaseline(props.dog, props.events, props.weightLogs),
    [props.dog, props.events, props.weightLogs],
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (file) {
      const validationError = validateImageFile(file);
      if (validationError) {
        setSaveError(validationError);
        e.target.value = "";
        return;
      }
    }
    setSaveError(null);
    setNewDogImageFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  async function handleResetDemo() {
    if (resettingDemo) return;
    setResettingDemo(true);
    try {
      await resetDemoData(props.dog, props.userIdInDB);
      props.onSave();
    } catch (error) {
      console.error("Error resetting demo data:", error);
      setSaveError("Couldn't reset the demo data. Please try again.");
    } finally {
      setResettingDemo(false);
      setConfirmResetDemo(false);
    }
  }

  function handleCancelEdit() {
    setIsEditing(false);
    setEditedName(props.dog.dogName);
    setEditedBreed(props.dog.breed ?? "");
    setEditedBreedId(props.dog.breedId);
    setEditedSex(props.dog.sex ?? "unknown");
    setEditedNeutered(Boolean(props.dog.neutered));
    setEditedDateOfBirth(props.dog.dateOfBirth ?? "");
    setEditedAge(props.dog.age ?? "");
    setEditedWeight(props.dog.weight ?? "");
    setEditedAdultWeight(props.dog.adultWeightKg ?? "");
    setEditedSize(props.dog.sizeCategory ?? "");
    setEditedActivity(props.dog.activityLevel ?? "");
    setEditedTrainingStage(props.dog.trainingStage ?? "");
    setEditedCoatType(props.dog.coatType ?? "");
    setEditedFoodType(props.dog.foodType ?? "");
    setEditedFeedingSchedule(props.dog.feedingSchedule ?? "");
    setEditedAllergies(props.dog.allergies ?? "");
    setEditedMedications(props.dog.medications ?? "");
    setEditedMedicalNotes(props.dog.medicalNotes ?? "");
    setEditedTemperament(props.dog.temperamentNotes ?? "");
    setPreviewUrl(null);
    setNewDogImageFile(null);
    setConfirmingDelete(false);
    setSaveError(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!editedName.trim()) {
      setSaveError("Your dog needs a name.");
      return;
    }

    setIsSubmitting(true);
    setSaveError(null);

    let imageUrl = props.dog.dogImage;

    if (newDogImageFile) {
      const filePath = `${props.householdId}/${crypto.randomUUID()}`;
      const { error } = await supabase.storage
        .from("dog-images")
        .upload(filePath, newDogImageFile);

      if (error) {
        console.error(error);
        setSaveError("Couldn't upload the new photo. Please try again.");
        setIsSubmitting(false);
        return;
      }

      const { data } = supabase.storage
        .from("dog-images")
        .getPublicUrl(filePath);

      imageUrl = data.publicUrl;
    }

    // ✅ Update dog profile
    const { error } = await supabase
      .from("Dogs")
      .update({
        dogName: editedName.trim(),
        breed: editedBreed.trim() || null,
        breedId: editedBreedId ?? null,
        sex: editedSex,
        neutered: editedNeutered,
        dateOfBirth: editedDateOfBirth || null,
        dogImage: imageUrl,
        age:
          ageYearsFromDateOfBirth(editedDateOfBirth || undefined) ??
          (editedAge === "" ? null : editedAge),
        weight: editedWeight === "" ? null : editedWeight,
        adultWeightKg: editedAdultWeight === "" ? null : editedAdultWeight,
        sizeCategory: editedSize || null,
        activityLevel: editedActivity || null,
        trainingStage: editedTrainingStage || null,
        coatType: editedCoatType.trim() || null,
        foodType: editedFoodType.trim() || null,
        feedingSchedule: editedFeedingSchedule.trim() || null,
        allergies: editedAllergies.trim() || null,
        medications: editedMedications.trim() || null,
        medicalNotes: editedMedicalNotes.trim() || null,
        temperamentNotes: editedTemperament.trim() || null,
      })
      .eq("dogId", props.dog.dogId);

    if (error) {
      console.error(error);
      setSaveError("Couldn't save the profile. Please try again.");
      setIsSubmitting(false);
      return;
    }

    // ✅ Log weight IF it changed
    const currentWeight = props.dog.weight ?? null;
    const nextWeight = editedWeight === "" ? null : Number(editedWeight);

    if (nextWeight !== currentWeight && nextWeight !== null) {
      const { error: weightError } = await supabase
        .from("WeightLog")
        .insert({
          id: crypto.randomUUID(),
          dogId: props.dog.dogId,
          weight: nextWeight,
          recordedAt: new Date().toISOString(),
        });

      if (weightError) {
        console.error("Error logging weight:", weightError);
        setSaveError(
          "Profile saved, but the weight history entry couldn't be added.",
        );
      }

      props.onWeightLogged();
    }

    setIsSubmitting(false);
    setIsEditing(false);
    props.onSave();
  }

  function handleExport() {
    const eventLabels = Object.fromEntries(
      Object.entries(EVENT_DISPLAY).map(([type, meta]) => [type, meta.label]),
    ) as Record<string, string>;
    const csv = buildDogExportCsv(
      props.dog,
      props.events,
      props.weightLogs,
      eventLabels,
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = dogExportFilename(props.dog.dogName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleLogWeight(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const weight = Number(weightInput);

    if (!Number.isFinite(weight) || weight <= 0) {
      setWeightError("Enter a weight greater than zero.");
      return;
    }

    setWeightPending(true);
    setWeightError(null);

    const { error } = await supabase.from("WeightLog").insert({
      id: crypto.randomUUID(),
      dogId: props.dog.dogId,
      weight,
      recordedAt: new Date().toISOString(),
    });

    if (error) {
      console.error("Error logging weight:", error);
      setWeightError("Couldn't save that weight. Please try again.");
    } else {
      setWeightInput("");
      props.onWeightLogged();
    }

    setWeightPending(false);
  }

  const displayImage = previewUrl ?? props.dog.dogImage;
  const pottySummary = useMemo(
    () => summarizePotty(props.events, props.dog),
    [props.events, props.dog],
  );
  const collapsePotty =
    (props.dog.trainingStage === "adult" ||
      props.dog.trainingStage === "senior") &&
    pottySummary.todayAccidents === 0;
  const careDetails = [
    { label: "Food", value: props.dog.foodType },
    { label: "Feeding schedule", value: props.dog.feedingSchedule },
    { label: "Coat", value: props.dog.coatType },
    { label: "Allergies", value: props.dog.allergies },
    { label: "Medications", value: props.dog.medications },
    { label: "Medical notes", value: props.dog.medicalNotes },
    { label: "Temperament", value: props.dog.temperamentNotes },
    { label: "Notes", value: props.dog.notes },
  ].filter((item): item is { label: string; value: string } =>
    Boolean(item.value?.trim()),
  );

  return (
    <div className="mx-auto max-w-[600px] pt-2">
      {/* Profile Card */}
      <div className="w-full rounded-3xl p-6 bg-white border border-warm-brown/10 mb-6">
        {!isEditing ? (
          <>
            <div className="flex gap-5 mb-5">
              {/* Image */}
              <div>
                {displayImage ? (
                  <img
                    src={displayImage}
                    alt={props.dog.dogName}
                    className="w-24 h-24 rounded-2xl object-cover"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-2xl bg-light-tan flex items-center justify-center text-4xl">
                    🐾
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-bold text-warm-brown">
                    {props.dog.dogName}
                  </h2>
                  {isDemoDog(props.dog) && (
                    <span className="rounded-full bg-light-tan px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-warm-brown">
                      Demo data
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  {props.dog.breed && (
                    <div className="px-3 py-2 rounded-xl bg-purple-50">
                      <p className="text-xs uppercase text-purple-600">Breed</p>
                      <p className="text-sm font-semibold text-purple-800">
                        {props.dog.breed}
                      </p>
                    </div>
                  )}

                  {ageLabel && (
                    <div className="px-3 py-2 rounded-xl bg-amber-50">
                      <p className="text-xs uppercase text-amber-600">Age</p>
                      <p className="text-sm font-semibold text-amber-800">
                        {ageLabel}
                      </p>
                    </div>
                  )}

                  {props.dog.sex && props.dog.sex !== "unknown" && (
                    <div className="px-3 py-2 rounded-xl bg-sky-50">
                      <p className="text-xs uppercase text-sky-600">Sex</p>
                      <p className="text-sm font-semibold capitalize text-sky-800">
                        {props.dog.sex}
                        {props.dog.neutered ? " · neutered" : ""}
                      </p>
                    </div>
                  )}

                  {props.dog.sizeCategory &&
                    props.dog.sizeCategory !== "unknown" && (
                      <div className="px-3 py-2 rounded-xl bg-orange-50">
                        <p className="text-xs uppercase text-orange-600">
                          Size
                        </p>
                        <p className="text-sm font-semibold capitalize text-orange-800">
                          {props.dog.sizeCategory}
                        </p>
                      </div>
                    )}

                  {latestWeight != null && (
                    <div className="px-3 py-2 rounded-xl bg-green-50">
                      <p className="text-xs uppercase text-green-600">Weight</p>
                      <p className="text-sm font-semibold text-green-800">
                        {latestWeight} kg
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {isDemoDog(props.dog) && (
              <button
                type="button"
                onClick={() => setConfirmResetDemo(true)}
                disabled={resettingDemo}
                className="mb-2 w-full text-center text-xs font-medium text-text-muted underline underline-offset-2 hover:text-warm-brown disabled:opacity-50"
              >
                {resettingDemo ? "Resetting demo…" : "Reset demo history"}
              </button>
            )}

            {saveError && (
              <p
                role="alert"
                className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                {saveError}
              </p>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setSaveError(null);
                  setIsEditing(true);
                }}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium text-warm-brown border border-warm-brown/20 hover:bg-light-tan"
              >
                Edit profile
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-warm-brown/20 px-4 py-2.5 text-sm font-semibold text-warm-brown transition hover:bg-light-tan"
                title="Download a care report"
              >
                <DownloadIcon className="h-4 w-4" />
                <span>Export</span>
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Title */}
            <h2 className="text-lg font-semibold text-warm-brown mb-4">
              Edit profile
            </h2>

            {/* Name */}
            <div className="mb-4">
              <label
                htmlFor="edit-dog-name"
                className="block text-xs font-semibold text-text-muted uppercase tracking-wide mb-1"
              >
                Name
              </label>
              <input
                id="edit-dog-name"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
              />
            </div>

            <div className="mb-4">
              <BreedCombobox
                breedId={editedBreedId}
                breedName={editedBreed}
                onChange={(selection) => {
                  setEditedBreedId(selection.breedId);
                  setEditedBreed(selection.breedName);
                  if (selection.breed && !editedSize) {
                    setEditedSize(selection.breed.size);
                  }
                }}
              />
            </div>

            {/* Image Upload */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wide mb-1">
                Dog Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="w-full text-sm text-text-dark file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-warm-brown file:text-white hover:file:bg-warm-brown/90"
              />
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Image Preview"
                  className="mt-2 w-24 h-24 object-cover rounded-xl"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label
                  htmlFor="edit-dog-sex"
                  className="block text-xs font-semibold text-text-muted uppercase mb-1"
                >
                  Sex
                </label>
                <select
                  id="edit-dog-sex"
                  value={editedSex}
                  onChange={(e) => setEditedSex(e.target.value as DogSex)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                >
                  <option value="unknown">Not sure</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="edit-dog-dob"
                  className="block text-xs font-semibold text-text-muted uppercase mb-1"
                >
                  Date of birth
                </label>
                <input
                  id="edit-dog-dob"
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  value={editedDateOfBirth}
                  onChange={(e) => setEditedDateOfBirth(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label
                  htmlFor="edit-dog-weight"
                  className="block text-xs font-semibold text-text-muted uppercase mb-1"
                >
                  Weight (kg)
                </label>
                <input
                  id="edit-dog-weight"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={editedWeight}
                  onChange={(e) =>
                    setEditedWeight(
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                  className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-dog-adult-weight"
                  className="block text-xs font-semibold text-text-muted uppercase mb-1"
                >
                  Adult weight (kg)
                </label>
                <input
                  id="edit-dog-adult-weight"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={editedAdultWeight}
                  onChange={(e) =>
                    setEditedAdultWeight(
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                  className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                />
              </div>
            </div>

            <details className="mb-4 rounded-2xl border border-warm-brown/15 bg-light-tan/60 p-4">
              <summary className="cursor-pointer text-sm font-semibold text-warm-brown">
                More details (optional)
              </summary>
              <div className="mt-4 space-y-4">
                <label className="flex items-center gap-2 text-sm text-text-dark">
                  <input
                    type="checkbox"
                    checked={editedNeutered}
                    onChange={(e) => setEditedNeutered(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-warm-brown focus:ring-warm-brown"
                  />
                  Neutered / spayed
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="edit-dog-size"
                      className="block text-xs font-semibold text-text-muted uppercase mb-1"
                    >
                      Size
                    </label>
                    <select
                      id="edit-dog-size"
                      value={editedSize}
                      onChange={(e) =>
                        setEditedSize(e.target.value as DogSize | "")
                      }
                      className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                    >
                      <option value="">Not sure</option>
                      <option value="toy">Toy</option>
                      <option value="small">Small</option>
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                      <option value="giant">Giant</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="edit-dog-activity"
                      className="block text-xs font-semibold text-text-muted uppercase mb-1"
                    >
                      Activity
                    </label>
                    <select
                      id="edit-dog-activity"
                      value={editedActivity}
                      onChange={(e) =>
                        setEditedActivity(
                          e.target.value as ActivityLevel | "",
                        )
                      }
                      className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                    >
                      <option value="">Not sure</option>
                      <option value="low">Low</option>
                      <option value="moderate">Moderate</option>
                      <option value="high">High</option>
                      <option value="very_high">Very high</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="edit-dog-stage"
                      className="block text-xs font-semibold text-text-muted uppercase mb-1"
                    >
                      Life stage
                    </label>
                    <select
                      id="edit-dog-stage"
                      value={editedTrainingStage}
                      onChange={(e) =>
                        setEditedTrainingStage(
                          e.target.value as TrainingStage | "",
                        )
                      }
                      className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                    >
                      <option value="">Not sure</option>
                      <option value="puppy">Puppy</option>
                      <option value="adolescent">Adolescent</option>
                      <option value="adult">Adult</option>
                      <option value="senior">Senior</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="edit-dog-coat"
                      className="block text-xs font-semibold text-text-muted uppercase mb-1"
                    >
                      Coat
                    </label>
                    <input
                      id="edit-dog-coat"
                      value={editedCoatType}
                      onChange={(e) => setEditedCoatType(e.target.value)}
                      placeholder="short, double, curly"
                      className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="edit-dog-food"
                      className="block text-xs font-semibold text-text-muted uppercase mb-1"
                    >
                      Food
                    </label>
                    <input
                      id="edit-dog-food"
                      value={editedFoodType}
                      onChange={(e) => setEditedFoodType(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="edit-dog-feeding"
                      className="block text-xs font-semibold text-text-muted uppercase mb-1"
                    >
                      Feeding schedule
                    </label>
                    <input
                      id="edit-dog-feeding"
                      value={editedFeedingSchedule}
                      onChange={(e) => setEditedFeedingSchedule(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="edit-dog-allergies"
                    className="block text-xs font-semibold text-text-muted uppercase mb-1"
                  >
                    Allergies
                  </label>
                  <input
                    id="edit-dog-allergies"
                    value={editedAllergies}
                    onChange={(e) => setEditedAllergies(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-dog-medications"
                    className="block text-xs font-semibold text-text-muted uppercase mb-1"
                  >
                    Medications
                  </label>
                  <input
                    id="edit-dog-medications"
                    value={editedMedications}
                    onChange={(e) => setEditedMedications(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-dog-medical-notes"
                    className="block text-xs font-semibold text-text-muted uppercase mb-1"
                  >
                    Medical notes
                  </label>
                  <textarea
                    id="edit-dog-medical-notes"
                    rows={2}
                    maxLength={1000}
                    value={editedMedicalNotes}
                    onChange={(e) => setEditedMedicalNotes(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream resize-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-dog-temperament"
                    className="block text-xs font-semibold text-text-muted uppercase mb-1"
                  >
                    Temperament
                  </label>
                  <textarea
                    id="edit-dog-temperament"
                    rows={2}
                    maxLength={500}
                    value={editedTemperament}
                    onChange={(e) => setEditedTemperament(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream resize-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-dog-age-fallback"
                    className="block text-xs font-semibold text-text-muted uppercase mb-1"
                  >
                    Age (if DOB unknown)
                  </label>
                  <input
                    id="edit-dog-age-fallback"
                    type="number"
                    min="0"
                    max="30"
                    value={editedAge}
                    onChange={(e) =>
                      setEditedAge(
                        e.target.value === "" ? "" : Number(e.target.value),
                      )
                    }
                    className="w-full px-4 py-3 rounded-xl border border-warm-brown/20 bg-cream"
                  />
                </div>
              </div>
            </details>

            {saveError && (
              <p role="alert" className="mb-4 text-sm text-rose-700">
                {saveError}
              </p>
            )}

            {/* Buttons */}
            <div className="flex gap-3 mb-6">
              <button
                type="button"
                onClick={handleCancelEdit}
                className="flex-1 py-3 rounded-xl text-sm font-semibold border border-warm-brown/20 text-warm-brown hover:bg-light-tan"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-3 rounded-xl text-sm font-semibold bg-warm-brown text-white hover:opacity-90 disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Save"}
              </button>
            </div>

            {/* Danger Zone */}
            <div className="pt-4 border-t border-warm-brown/10">
              {!props.isOwner ? (
                <p className="text-xs text-text-muted text-center">
                  Only the household owner can remove a dog.
                </p>
              ) : !confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="w-full py-2.5 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-50"
                >
                  Remove {props.dog.dogName}
                </button>
              ) : (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-4">
                  <p className="text-sm font-semibold text-rose-700 text-center mb-1">
                    Are you sure?
                  </p>
                  <p className="text-xs text-rose-500 text-center mb-4">
                    This will permanently delete {props.dog.dogName}.
                  </p>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="flex-1 py-2.5 rounded-xl border border-warm-brown/20 text-warm-brown"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onDeleteDog(props.dog.dogId)}
                      className="flex-1 py-2.5 rounded-xl bg-rose-500 text-white hover:bg-rose-600"
                    >
                      Yes, remove
                    </button>
                  </div>
                </div>
              )}
            </div>
          </form>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Dog profile sections"
        className="mb-5 grid grid-cols-3 rounded-2xl bg-light-tan/60 p-1"
      >
        {[
          { id: "overview" as const, label: "Overview" },
          {
            id: "history" as const,
            label: `History (${sortedEvents.length})`,
          },
          { id: "weight" as const, label: "Weight & insights" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={profileTab === tab.id}
            onClick={() => setProfileTab(tab.id)}
            className={`min-h-[40px] rounded-xl px-2 py-2 text-xs font-semibold transition ${
              profileTab === tab.id
                ? "bg-white text-warm-brown shadow-sm"
                : "text-text-muted hover:text-warm-brown"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {profileTab === "overview" && (
        <div role="tabpanel" aria-label="Overview" className="space-y-5">
          {careDetails.length > 0 && (
            <section className="rounded-3xl border border-warm-brown/10 bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-fraunces text-lg font-bold text-warm-brown">
                Care details
              </h2>
              <dl className="space-y-2.5">
                {careDetails.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl bg-cream px-3.5 py-2.5"
                  >
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                      {item.label}
                    </dt>
                    <dd className="mt-0.5 text-sm text-text-dark">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {collapsePotty ? (
            <details className="rounded-3xl border border-warm-brown/10 bg-white p-4 shadow-sm">
              <summary className="cursor-pointer list-none text-sm font-semibold text-warm-brown">
                Toilet & potty summary ▾
              </summary>
              <div className="mt-4">
                <PottyDashboard
                  summary={pottySummary}
                  dogName={props.dog.dogName}
                />
              </div>
            </details>
          ) : (
            <PottyDashboard
              summary={pottySummary}
              dogName={props.dog.dogName}
            />
          )}
        </div>
      )}

      {profileTab === "weight" && (
        <div role="tabpanel" aria-label="Weight and insights" className="space-y-5">
          {/* Weight history */}
          <div className="rounded-3xl border border-warm-brown/10 bg-white p-5 shadow-sm">
            <h2 className="mb-3 font-fraunces text-lg font-bold text-warm-brown">
              Weight history
            </h2>

            <form onSubmit={handleLogWeight} className="mb-4 flex gap-2">
              <label htmlFor="new-weight" className="sr-only">
                New weight in kilograms
              </label>
              <input
                id="new-weight"
                type="number"
                min="0.1"
                step="0.1"
                inputMode="decimal"
                value={weightInput}
                onChange={(event) => setWeightInput(event.target.value)}
                placeholder="New weight (kg)"
                className="min-w-0 flex-1 rounded-xl border border-warm-brown/20 bg-cream px-3 py-2.5 text-sm text-text-dark focus:border-warm-brown focus:outline-none"
              />
              <button
                type="submit"
                disabled={weightPending}
                className="min-h-[42px] shrink-0 rounded-xl bg-warm-brown px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {weightPending ? "Saving…" : "Log weight"}
              </button>
            </form>

            {weightError && (
              <p role="alert" className="mb-3 text-xs text-rose-700">
                {weightError}
              </p>
            )}

            {sortedWeights.length === 0 ? (
              <p className="text-sm text-text-muted">No weight entries yet.</p>
            ) : (
              <div className="divide-y divide-warm-brown/10">
                {sortedWeights.map((weight) => (
                  <div
                    key={weight.id}
                    className="flex justify-between py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <span className="font-semibold text-text-dark">
                      {weight.weight} kg
                    </span>
                    <span className="text-text-muted">
                      {getTimeAgo(weight.recordedAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <HealthInsights
            report={healthBaseline}
            dogName={props.dog.dogName}
            onFeedback={(insight, response) =>
              recordInsightFeedback({
                dogId: props.dog.dogId,
                householdId: props.householdId,
                insightKey: insight.id,
                insightKind: insight.kind,
                severity: insight.severity,
                response,
                userId: props.userIdInDB,
              })
            }
          />
        </div>
      )}

      {profileTab === "history" && (
        <div
          role="tabpanel"
          aria-label="Event history"
          className="rounded-3xl border border-warm-brown/10 bg-white p-5 shadow-sm"
        >
          <h2 className="mb-3 font-fraunces text-lg font-bold text-warm-brown">
            Event history
          </h2>

          {sortedEvents.length === 0 ? (
            <p className="rounded-2xl bg-cream px-4 py-5 text-center text-sm text-text-muted">
              No care events logged for {props.dog.dogName} yet.
            </p>
          ) : (
            <>
              {sortedEvents.slice(0, visibleEvents).map((event) => {
                const c = EVENT_COLOURS[event.type] ?? {
                  bg: "bg-gray-50",
                  text: "text-gray-800",
                  emoji: "📋",
                };

                return (
                  <div
                    key={event.id}
                    className={`mb-2.5 rounded-2xl p-3.5 ${c.bg}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className={`text-sm font-semibold ${c.text}`}>
                          {c.emoji}{" "}
                          {EVENT_DISPLAY[event.type]?.label ?? event.type}
                          {event.type === "toilet" &&
                            event.subtype &&
                            ` ${event.subtype === "pee" ? "💧" : event.subtype === "poo" ? "💩" : ""}`}
                          {event.type === "toilet" &&
                            event.pottyOutcome === "success" &&
                            " ✅"}
                          {(event.isAccident ||
                            event.pottyOutcome === "accident") &&
                            " ⚠️"}
                        </span>
                        <p className="mt-0.5 text-xs text-text-muted">
                          {getTimeAgo(event.timestamp)}
                        </p>
                        {event.note && (
                          <p className="mt-1 text-xs italic text-text-dark">
                            “{event.note}”
                          </p>
                        )}
                      </div>
                      {(props.isOwner || event.userId === props.userIdInDB) && (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingEventId(event.id)}
                            aria-label="Edit event"
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-warm-brown transition hover:bg-white/70"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEventId(event.id)}
                            aria-label="Delete event"
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-rose-500 transition hover:bg-white/70 hover:text-rose-700"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    <EventReactions
                      eventId={event.id}
                      reactions={props.reactions.filter(
                        (reaction) => reaction.eventId === event.id,
                      )}
                      comments={props.comments.filter(
                        (comment) => comment.eventId === event.id,
                      )}
                      currentUserId={props.userIdInDB}
                      members={props.members}
                      isOwner={props.isOwner}
                      onToggleReaction={(eventId, emoji) =>
                        props.onToggleReaction(eventId, emoji)
                      }
                      onAddComment={(eventId, body) =>
                        props.onAddComment(eventId, body)
                      }
                      onDeleteComment={(commentId) =>
                        props.onDeleteComment(commentId)
                      }
                    />
                  </div>
                );
              })}

              {sortedEvents.length > visibleEvents && (
                <button
                  type="button"
                  onClick={() => setVisibleEvents((v) => v + 10)}
                  className="mt-2 w-full rounded-xl py-2.5 text-sm font-semibold text-warm-brown transition-colors hover:bg-warm-brown/10"
                >
                  Load more
                </button>
              )}
            </>
          )}
        </div>
      )}

      {confirmDeleteEventId && (
        <Modal
          title="Delete this event?"
          description="This action cannot be undone."
          onClose={() => setConfirmDeleteEventId(null)}
          size="sm"
          footer={
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  props.onDeleteEvent(confirmDeleteEventId);
                  setConfirmDeleteEventId(null);
                }}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-rose-500 text-white hover:bg-rose-600 transition-colors"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteEventId(null)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium text-warm-brown border border-warm-brown/20 hover:bg-light-tan transition-colors"
              >
                Cancel
              </button>
            </div>
          }
        >
          <p className="text-sm text-text-muted">
            This removes the care event from the household history.
          </p>
        </Modal>
      )}

      {editingEvent && (
        <EditEventModal
          event={editingEvent}
          onClose={() => setEditingEventId(null)}
          onSaved={props.onSave}
        />
      )}

      {confirmResetDemo && (
        <ConfirmDialog
          title="Reset the demo history?"
          description="This replaces the sample events and weights for this dog."
          confirmLabel="Reset demo history"
          pending={resettingDemo}
          onConfirm={() => void handleResetDemo()}
          onCancel={() => setConfirmResetDemo(false)}
        >
          <p className="text-sm text-text-muted">
            The demo dog, household and routine stay in place. Only its
            synthetic events and weights are rebuilt.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
