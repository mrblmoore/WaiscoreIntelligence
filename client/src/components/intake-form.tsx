import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { participantInfoSchema, type ParticipantInfo, TEST_CONFIGURATIONS } from "@shared/schema";

interface IntakeFormProps {
  onSubmit: (data: ParticipantInfo) => void;
  isLoading: boolean;
}

export default function IntakeForm({ onSubmit, isLoading }: IntakeFormProps) {
  const form = useForm<ParticipantInfo>({
    resolver: zodResolver(participantInfoSchema),
    defaultValues: {
      age: 18,
      education: "high_school",
      nativeLanguages: "",
      culturalBackground: "",
      conditions: {
        none: false,
        adhd: false,
        dyslexia: false,
        anxiety: false,
        other: false,
      },
      otherConditions: "",
      testLength: "full",
    },
  });

  const handleSubmit = (data: ParticipantInfo) => {
    onSubmit(data);
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold text-slate-900">Background Information</CardTitle>
        <p className="text-slate-600">
          This information helps us provide more accurate and culturally-sensitive assessment results.
        </p>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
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
                        min="18"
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
                        <SelectItem value="less_than_high_school">Less than High School</SelectItem>
                        <SelectItem value="high_school">High School/GED</SelectItem>
                        <SelectItem value="some_college">Some College</SelectItem>
                        <SelectItem value="associates">Associate's Degree</SelectItem>
                        <SelectItem value="bachelors">Bachelor's Degree</SelectItem>
                        <SelectItem value="masters">Master's Degree</SelectItem>
                        <SelectItem value="doctorate">Doctoral Degree</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="testLength"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assessment Length</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select assessment length" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="very_short">Very Short Screener (25 questions, ~15 mins) - ⚠️ Low reliability</SelectItem>
                      <SelectItem value="short">Short-Form WAIS (52 questions, ~35 mins) - ✅ Moderate reliability</SelectItem>
                      <SelectItem value="extended">Extended Assessment (78 questions, ~50 mins) - ✅ All cognitive domains</SelectItem>
                      <SelectItem value="full">Full Test (130 questions, ~75 mins) - ✅ High reliability</SelectItem>
                      <SelectItem value="clinical">Clinical Gold Standard (156 questions, ~90 mins) - ✅ Very high reliability</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-slate-500">Longer assessments provide more accurate results</p>
                  
                  {/* Subtest Information Display */}
                  {field.value && (
                    <Alert className="mt-3 bg-blue-50 border-blue-200">
                      <AlertDescription>
                        <div className="space-y-2">
                          <div className="font-medium text-blue-900">
                            {TEST_CONFIGURATIONS[field.value as keyof typeof TEST_CONFIGURATIONS]?.name} - Subtests Included:
                          </div>
                          <div className="text-sm text-blue-800">
                            {(() => {
                              const config = TEST_CONFIGURATIONS[field.value as keyof typeof TEST_CONFIGURATIONS];
                              if (!config) return '';
                              
                              const subtestNames = {
                                vocabulary: 'Vocabulary (word definitions)',
                                similarities: 'Similarities (abstract reasoning)',
                                comprehension: 'Comprehension (social judgment)',
                                arithmetic: 'Arithmetic (mental calculation)',
                                digit_span: 'Digit Span (backwards recall)',
                                letter_number_sequencing: 'Letter-Number Sequencing (dual-task memory)',
                                logic_sequences: 'Logic Sequences (pattern reasoning)',
                                pattern_completion: 'Pattern Completion (visual patterns)',
                                figure_weights: 'Figure Weights (quantitative logic)',
                                symbol_search: 'Symbol Search (rapid matching)',
                                coding: 'Coding (symbol-number pairing)',
                                visual_puzzles: 'Visual Puzzles (spatial assembly)',
                                matrix_reasoning: 'Matrix Reasoning (logical matrices)'
                              };
                              
                              return config.subtests.map(subtest => 
                                subtestNames[subtest as keyof typeof subtestNames] || subtest
                              ).join(' • ');
                            })()}
                          </div>
                          <div className="text-xs text-blue-700">
                            {TEST_CONFIGURATIONS[field.value as keyof typeof TEST_CONFIGURATIONS]?.reliability} • {TEST_CONFIGURATIONS[field.value as keyof typeof TEST_CONFIGURATIONS]?.useCase}
                          </div>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="nativeLanguages"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Native Language(s)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., English, Spanish, Mandarin"
                      {...field}
                    />
                  </FormControl>
                  <p className="text-sm text-slate-500">List all languages you spoke before age 5</p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="culturalBackground"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cultural Background</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="Briefly describe your cultural background or upbringing context"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="conditions"
              render={() => (
                <FormItem>
                  <FormLabel>Learning or Cognitive Considerations</FormLabel>
                  <div className="space-y-3">
                    {[
                      { key: "none" as const, label: "No known learning or cognitive conditions" },
                      { key: "adhd" as const, label: "ADHD" },
                      { key: "dyslexia" as const, label: "Dyslexia or Reading Difficulties" },
                      { key: "anxiety" as const, label: "Test Anxiety" },
                      { key: "other" as const, label: "Other (please specify below)" },
                    ].map((condition) => (
                      <FormField
                        key={condition.key}
                        control={form.control}
                        name={`conditions.${condition.key}`}
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel className="text-sm font-normal">
                                {condition.label}
                              </FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="otherConditions"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="Please specify any other conditions or accommodations needed"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="pt-6 border-t border-slate-200">
              <Button
                type="submit"
                disabled={isLoading}
                className="bg-clinical-blue hover:bg-blue-700 text-white px-8 py-3"
              >
                {isLoading ? "Starting Assessment..." : "Begin Assessment"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
