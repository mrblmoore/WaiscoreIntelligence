import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, ArrowLeft, User, Brain, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { participantInfoSchema, type ParticipantInfo, ADULT_TEST_CONFIGURATIONS, CHILD_TEST_CONFIGURATIONS } from "@shared/schema";
import { useLanguage } from "@/contexts/language-context";

interface IntakeWizardProps {
  onSubmit: (data: ParticipantInfo) => void;
  isLoading: boolean;
}

const STEPS = [
  { id: 1, title: "Basic Information", icon: User, description: "Age, education, and background" },
  { id: 2, title: "Background & History", icon: Brain, description: "Learning history and conditions" },
  { id: 3, title: "Test Preferences", icon: Settings, description: "Assessment type and options" },
];

export default function IntakeWizard({ onSubmit, isLoading }: IntakeWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const { currentLanguage } = useLanguage();
  
  const form = useForm<ParticipantInfo>({
    resolver: zodResolver(participantInfoSchema),
    defaultValues: {
      age: 18,
      preferredLanguage: currentLanguage,
      education: "high_school",
      occupation: "",
      nativeLanguages: "",
      culturalBackground: "",
      conditions: {
        none: false,
        adhd: false,
        asd: false,
        anxiety: false,
        tbi: false,
        dyslexia: false,
        epilepsy: false,
        other: false,
      },
      otherConditions: "",
      learningHistory: {
        giftedProgram: false,
        iep: false,
        previousTesting: false,
      },
      workstyle: {
        teamwork: "mixed",
        thinking: "mixed",
        approach: "mixed",
      },
      lifestyle: {
        sleepQuality: "good",
        sleepHours: 7,
        substances: {
          none: false,
          stimulants: false,
          antidepressants: false,
          sleep_meds: false,
          other: false,
        },
        substanceDetails: "",
        exercise: "weekly",
        diet: "good",
      },
      testLength: "full",
    },
  });

  const watchedAge = form.watch("age");
  const isChild = watchedAge < 16;
  const testConfigurations = isChild ? CHILD_TEST_CONFIGURATIONS : ADULT_TEST_CONFIGURATIONS;

  const nextStep = async () => {
    const fieldsToValidate = getFieldsForStep(currentStep);
    const isValid = await form.trigger(fieldsToValidate);
    
    if (isValid && currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const getFieldsForStep = (step: number): (keyof ParticipantInfo)[] => {
    switch (step) {
      case 1:
        return ["age", "education", "nativeLanguages", "culturalBackground"];
      case 2:
        return ["conditions", "learningHistory"];
      case 3:
        return ["testLength"];
      default:
        return [];
    }
  };

  const handleSubmit = (data: ParticipantInfo) => {
    console.log('Intake form handleSubmit called with data:', data);
    // Auto-determine test type based on age
    const testType = data.age < 16 ? "child" : "adult";
    console.log('Calling onSubmit with testType:', testType);
    onSubmit({ ...data, testType });
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-xl font-semibold text-slate-900">Basic Information</h3>
              <p className="text-slate-600 mt-2">Tell us about yourself to personalize your assessment</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="age"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Age</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="6"
                        max="100"
                        placeholder="Enter your age"
                        {...field}
                        value={field.value || ""}
                        onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 18)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="education"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Highest Education Completed</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select education level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {isChild ? (
                          <>
                            <SelectItem value="elementary">Elementary School</SelectItem>
                            <SelectItem value="middle_school">Middle School</SelectItem>
                            <SelectItem value="high_school">High School (Current)</SelectItem>
                          </>
                        ) : (
                          <>
                            <SelectItem value="less_than_high_school">Less than High School</SelectItem>
                            <SelectItem value="high_school">High School/GED</SelectItem>
                            <SelectItem value="some_college">Some College</SelectItem>
                            <SelectItem value="associates">Associate's Degree</SelectItem>
                            <SelectItem value="bachelors">Bachelor's Degree</SelectItem>
                            <SelectItem value="masters">Master's Degree</SelectItem>
                            <SelectItem value="doctorate">Doctorate/PhD</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {!isChild && (
              <FormField
                control={form.control}
                name="occupation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Occupation (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Software Engineer, Teacher, Student" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="nativeLanguages"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Native Language(s)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., English, Spanish, Mandarin" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="culturalBackground"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cultural Background (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Mexican-American, Chinese, European" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {isChild && (
              <Alert>
                <Brain className="h-4 w-4" />
                <AlertDescription>
                  Based on your age, you'll receive a child-appropriate assessment designed specifically for ages 6-15.
                </AlertDescription>
              </Alert>
            )}
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-xl font-semibold text-slate-900">Background & History</h3>
              <p className="text-slate-600 mt-2">Help us understand your background for more accurate results</p>
            </div>

            {/* Learning Conditions */}
            <div>
              <FormLabel className="text-base font-medium">Learning or Cognitive Conditions</FormLabel>
              <p className="text-sm text-slate-500 mb-4">Please select any that apply to you</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Object.entries(form.watch("conditions") || {}).map(([key, _]) => (
                  <FormField
                    key={key}
                    control={form.control}
                    name={`conditions.${key}` as any}
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <FormLabel className="text-sm font-normal">
                          {key === "none" ? "None of the above" :
                           key === "adhd" ? "ADHD" :
                           key === "asd" ? "Autism Spectrum" :
                           key === "anxiety" ? "Anxiety" :
                           key === "tbi" ? "Brain Injury" :
                           key === "dyslexia" ? "Dyslexia" :
                           key === "epilepsy" ? "Epilepsy" :
                           "Other"}
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </div>

            {form.watch("conditions.other") && (
              <FormField
                control={form.control}
                name="otherConditions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Please specify other conditions</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe any other relevant conditions..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Learning History */}
            <div>
              <FormLabel className="text-base font-medium">Educational History</FormLabel>
              <p className="text-sm text-slate-500 mb-4">Select any that apply</p>
              <div className="space-y-3">
                <FormField
                  control={form.control}
                  name="learningHistory.giftedProgram"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="text-sm font-normal">
                        {isChild ? "Currently in gifted/talented program" : "Participated in gifted/talented programs"}
                      </FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="learningHistory.iep"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="text-sm font-normal">
                        {isChild ? "Have an IEP or 504 plan" : "Had an IEP or 504 plan"}
                      </FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="learningHistory.previousTesting"
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="text-sm font-normal">
                        Previous cognitive or IQ testing
                      </FormLabel>
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-xl font-semibold text-slate-900">Test Preferences</h3>
              <p className="text-slate-600 mt-2">Choose the assessment that best fits your needs</p>
            </div>

            <FormField
              control={form.control}
              name="testLength"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assessment Type</FormLabel>
                  <div className="grid gap-4 mt-4">
                    {Object.entries(testConfigurations).map(([key, config]) => (
                      <label key={key} className="cursor-pointer">
                        <input
                          type="radio"
                          name="testLength"
                          value={key}
                          checked={field.value === key}
                          onChange={() => field.onChange(key)}
                          className="sr-only"
                        />
                        <Card className={`transition-all ${field.value === key 
                          ? 'ring-2 ring-clinical-blue bg-blue-50' 
                          : 'hover:bg-slate-50'}`}>
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-medium text-slate-900">{config.name}</h4>
                                <p className="text-sm text-slate-600 mt-1">{config.useCase}</p>
                                <div className="flex gap-4 mt-2 text-xs text-slate-500">
                                  <span>{config.questions} questions</span>
                                  <span>{config.reliability}</span>
                                  <span>Ages {config.ageRange}</span>
                                </div>
                              </div>
                              <div className={`w-4 h-4 rounded-full border-2 ${field.value === key 
                                ? 'bg-clinical-blue border-clinical-blue' 
                                : 'border-slate-300'}`}>
                                {field.value === key && (
                                  <div className="w-2 h-2 bg-white rounded-full m-0.5"></div>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Alert>
              <Brain className="h-4 w-4" />
              <AlertDescription>
                {isChild 
                  ? "Child assessments use age-appropriate questions and scoring norms designed specifically for developing minds."
                  : "Adult assessments include advanced cognitive domains and career-relevant analysis."}
              </AlertDescription>
            </Alert>
          </div>
        );

      default:
        return null;
    }
  };

  const progress = (currentStep / STEPS.length) * 100;

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between mb-4">
          <CardTitle className="text-2xl font-semibold text-slate-900">
            Assessment Setup
          </CardTitle>
          <div className="text-sm text-slate-500">
            Step {currentStep} of {STEPS.length}
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="space-y-2">
          <Progress value={progress} className="w-full" />
          <div className="flex justify-between">
            {STEPS.map((step) => (
              <div
                key={step.id}
                className={`flex items-center space-x-2 text-xs ${
                  currentStep >= step.id ? 'text-clinical-blue' : 'text-slate-400'
                }`}
              >
                <step.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{step.title}</span>
              </div>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit, (errors) => {
            console.log('Form validation errors:', errors);
          })} className="space-y-6">
            {renderStep()}

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="flex items-center space-x-2"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Previous</span>
              </Button>

              {currentStep === STEPS.length ? (
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="flex items-center space-x-2 bg-clinical-blue hover:bg-clinical-blue/90"
                  onClick={() => {
                    console.log('Start Assessment button clicked');
                    console.log('Form values:', form.getValues());
                    console.log('Form errors:', form.formState.errors);
                  }}
                >
                  <span>{isLoading ? 'Starting Assessment...' : 'Start Assessment'}</span>
                  <Brain className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={nextStep}
                  className="flex items-center space-x-2 bg-clinical-blue hover:bg-clinical-blue/90"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}