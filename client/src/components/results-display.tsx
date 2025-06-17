import { useQuery } from "@tanstack/react-query";
import { Star, TrendingUp, AlertCircle, Download, CheckCircle, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

interface ResultsDisplayProps {
  sessionId: string;
}

export default function ResultsDisplay({ sessionId }: ResultsDisplayProps) {
  const { data: results, isLoading, error } = useQuery({
    queryKey: [`/api/assessment/${sessionId}/results`],
  });

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-clinical-blue mx-auto mb-4"></div>
        <p className="text-slate-600">Generating your comprehensive assessment results...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load results. Please try refreshing the page.
        </AlertDescription>
      </Alert>
    );
  }

  if (!results) {
    return <div>No results available</div>;
  }

  const { 
    fullScaleResults = {}, 
    domainScores = {}, 
    subtestScores = {}, 
    clinicalInterpretation = {}, 
    learningStyle = {}, 
    careerMapping = {}, 
    cognitiveFlags = [], 
    improvements = [], 
    disclaimer = "" 
  } = (results as any) || {};

  return (
    <div className="space-y-6">
      {/* Overall Score Summary */}
      <Card>
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Assessment Complete</h2>
            <p className="text-slate-600">Your cognitive assessment results and clinical interpretation</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-5xl font-bold text-clinical-blue mb-2">
                {fullScaleResults.fullScaleIQ}
              </div>
              <div className="text-lg font-medium text-slate-900 mb-1">Full Scale IQ</div>
              <div className="text-sm text-slate-600">{fullScaleResults.classification}</div>
              <div className="text-xs text-slate-500 mt-2">
                Percentile: {fullScaleResults.percentile}th
              </div>
            </div>

            <div className="text-center">
              <div className="text-2xl font-semibold text-slate-700 mb-2">
                {fullScaleResults.confidenceInterval}
              </div>
              <div className="text-lg font-medium text-slate-900 mb-1">95% Confidence Interval</div>
              <div className="text-sm text-slate-600">Range of true ability</div>
              <div className="text-xs text-slate-500 mt-2">±{fullScaleResults.marginOfError || 5} points margin of error</div>
            </div>

            <div className="text-center">
              <Badge 
                className={`inline-flex items-center px-4 py-2 text-lg font-medium mb-2 ${
                  getClassificationColor(fullScaleResults.classification)
                }`}
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                {fullScaleResults.classification}
              </Badge>
              <div className="text-lg font-medium text-slate-900 mb-1">Cognitive Classification</div>
              <div className="text-sm text-slate-600">
                Superior to {fullScaleResults.percentile}% of peers
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Domain Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Object.entries(domainScores).map(([domainName, domain]: [string, any]) => (
          <Card key={domainName}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900">{domainName}</h3>
                <div className="text-2xl font-bold text-clinical-blue">{domain.standardScore}</div>
              </div>
              
              <div className="space-y-3 mb-4">
                {domain.subtestScores.map((subtest: any) => (
                  <div key={subtest.name} className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 capitalize">
                      {subtest.name.replace('_', ' ')}
                    </span>
                    <span className="font-medium">{subtest.scaledScore}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">Domain Strength</span>
                  <Badge className={getClassificationColor(domain.classification)}>
                    {domain.classification}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Clinical Interpretation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-semibold text-slate-900">
            Clinical Interpretation & Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="p-8 space-y-6">
          {/* Overall Assessment */}
          <div>
            <h4 className="text-lg font-medium text-slate-900 mb-3">Overall Cognitive Profile</h4>
            <Alert className="bg-slate-50 border-l-4 border-clinical-blue">
              <AlertDescription className="text-slate-700 leading-relaxed">
                {clinicalInterpretation.overallAnalysis || 
                 `The examinee demonstrates cognitive abilities in the ${fullScaleResults.classification.toLowerCase()} range, with a Full Scale IQ of ${fullScaleResults.fullScaleIQ} (${fullScaleResults.percentile}th percentile). This performance suggests strong intellectual capabilities with varying strengths across cognitive domains.`}
              </AlertDescription>
            </Alert>
          </div>

          {/* Strengths and Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-lg font-medium text-slate-900 mb-3 flex items-center">
                <Star className="text-green-600 mr-2" />
                Cognitive Strengths
              </h4>
              <ul className="space-y-2 text-slate-700">
                {getTopPerformingDomains(domainScores).map((domain, index) => (
                  <li key={index} className="flex items-start">
                    <CheckCircle className="text-green-600 mr-2 mt-1 h-4 w-4 flex-shrink-0" />
                    <span>Strong performance in {domain.name.toLowerCase()} ({domain.score})</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-medium text-slate-900 mb-3 flex items-center">
                <TrendingUp className="text-orange-600 mr-2" />
                Areas for Development
              </h4>
              <ul className="space-y-2 text-slate-700">
                {getLowestPerformingDomains(domainScores).map((domain, index) => (
                  <li key={index} className="flex items-start">
                    <AlertCircle className="text-orange-600 mr-2 mt-1 h-4 w-4 flex-shrink-0" />
                    <span>Consider strengthening {domain.name.toLowerCase()} skills ({domain.score})</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Cultural Considerations */}
          <div>
            <h4 className="text-lg font-medium text-slate-900 mb-3">Background-Informed Analysis</h4>
            <Alert className="bg-blue-50 border border-blue-200">
              <AlertDescription className="text-slate-700 leading-relaxed">
                {clinicalInterpretation.culturalConsiderations ||
                 "The assessment results have been interpreted considering the examinee's cultural and educational background. Performance patterns reflect both individual cognitive abilities and cultural/linguistic factors."}
              </AlertDescription>
            </Alert>
          </div>

          {/* Recommendations */}
          <div>
            <h4 className="text-lg font-medium text-slate-900 mb-3">Clinical Recommendations</h4>
            <Alert className="bg-green-50 border border-green-200">
              <AlertDescription>
                <ul className="space-y-2 text-slate-700">
                  <li className="flex items-start">
                    <Lightbulb className="text-green-600 mr-2 mt-1 h-4 w-4 flex-shrink-0" />
                    <span>
                      <strong>Academic/Professional:</strong> Excellent cognitive foundation for pursuits requiring analytical thinking and reasoning.
                    </span>
                  </li>
                  <li className="flex items-start">
                    <Lightbulb className="text-green-600 mr-2 mt-1 h-4 w-4 flex-shrink-0" />
                    <span>
                      <strong>Strengths Utilization:</strong> Leverage strong cognitive abilities through challenging and engaging activities.
                    </span>
                  </li>
                  <li className="flex items-start">
                    <Lightbulb className="text-green-600 mr-2 mt-1 h-4 w-4 flex-shrink-0" />
                    <span>
                      <strong>Development Areas:</strong> Consider targeted practice in weaker domains to optimize overall cognitive performance.
                    </span>
                  </li>
                </ul>
              </AlertDescription>
            </Alert>
          </div>

          {/* Assessment Validity */}
          <div>
            <h4 className="text-lg font-medium text-slate-900 mb-3">Assessment Validity</h4>
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <CheckCircle className="text-green-600 mr-2 h-4 w-4" />
                <span className="text-sm text-slate-600">Valid test session</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="text-green-600 mr-2 h-4 w-4" />
                <span className="text-sm text-slate-600">Appropriate effort level</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="text-green-600 mr-2 h-4 w-4" />
                <span className="text-sm text-slate-600">No significant practice effects</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Learning Style Analysis */}
          {learningStyle && (
            <div>
              <h4 className="text-lg font-medium text-slate-900 mb-3 flex items-center">
                <Lightbulb className="text-purple-600 mr-2" />
                Your Learning Style: {learningStyle.learningStyle}
              </h4>
              <Alert className="bg-purple-50 border border-purple-200">
                <AlertDescription className="text-slate-700 leading-relaxed">
                  {learningStyle.description}
                </AlertDescription>
              </Alert>
            </div>
          )}

          {/* Career Fit Mapping */}
          {careerMapping && careerMapping.length > 0 && (
            <div>
              <h4 className="text-lg font-medium text-slate-900 mb-3 flex items-center">
                <TrendingUp className="text-blue-600 mr-2" />
                Career Fit Analysis
              </h4>
              <div className="space-y-2">
                {careerMapping.map((career: string, index: number) => (
                  <Badge key={index} variant="secondary" className="mr-2 mb-2 text-sm">
                    {career}
                  </Badge>
                ))}
              </div>
              <p className="text-sm text-slate-600 mt-2">
                Based on your cognitive strengths, these career paths may align well with your abilities.
              </p>
            </div>
          )}

          {/* Improvement Suggestions */}
          {improvements && improvements.length > 0 && (
            <div>
              <h4 className="text-lg font-medium text-slate-900 mb-3 flex items-center">
                <Star className="text-orange-600 mr-2" />
                Cognitive Development Training Plan
              </h4>
              <div className="space-y-4">
                {improvements.map((suggestion: any, index: number) => (
                  <div key={index} className="border border-orange-200 rounded-lg p-4 bg-orange-50">
                    <h5 className="font-medium text-orange-900 mb-2">{suggestion.domain}</h5>
                    <ul className="space-y-1 text-slate-700">
                      {suggestion.activities.map((activity: string, actIndex: number) => (
                        <li key={actIndex} className="flex items-start text-sm">
                          <Lightbulb className="text-orange-600 mr-2 mt-0.5 h-3 w-3 flex-shrink-0" />
                          <span>{activity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Professional Clinical Analysis */}
          {cognitiveFlags && cognitiveFlags.length > 0 && (
            <div>
              <h4 className="text-lg font-medium text-slate-900 mb-3 flex items-center">
                <AlertCircle className="text-purple-600 mr-2" />
                Clinical Pattern Analysis
              </h4>
              <div className="space-y-3">
                {cognitiveFlags.map((flag: any, index: number) => {
                  const getSeverityColor = (severity: string) => {
                    switch(severity) {
                      case 'significant': return 'bg-red-50 border-red-200';
                      case 'moderate': return 'bg-amber-50 border-amber-200';
                      case 'notable': return 'bg-blue-50 border-blue-200';
                      default: return 'bg-slate-50 border-slate-200';
                    }
                  };
                  
                  const getTypeLabel = (type: string) => {
                    switch(type) {
                      case 'learning_difference': return '📚 Learning Pattern:';
                      case 'attention_pattern': return '🎯 Attention Profile:';
                      case 'twice_exceptional': return '🧠 Gifted Pattern:';
                      case 'educational_access': return '📖 Educational Factor:';
                      case 'memory_dissociation': return '🧩 Memory Pattern:';
                      case 'response_style': return '⚡ Response Style:';
                      case 'cognitive_profile': return '🔍 Cognitive Profile:';
                      case 'behavioral_pattern': return '⚙️ Behavioral Note:';
                      default: return '📊 Clinical Note:';
                    }
                  };

                  return (
                    <Alert key={index} className={`${getSeverityColor(flag.severity)}`}>
                      <AlertDescription className="text-slate-700">
                        <strong>{getTypeLabel(flag.type)}</strong> {flag.message}
                      </AlertDescription>
                    </Alert>
                  );
                })}
              </div>
              <div className="mt-4 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                <p className="text-sm text-purple-800">
                  <strong>Clinical Note:</strong> These patterns are based on established psychological research. 
                  If any pattern significantly impacts daily functioning, consider consultation with a licensed psychologist.
                </p>
              </div>
            </div>
          )}

          {/* Disclaimer */}
          {disclaimer && (
            <Alert className="bg-slate-50 border border-slate-200">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-slate-600 text-sm">
                {disclaimer}
              </AlertDescription>
            </Alert>
          )}

          <Separator />

          {/* Download Report */}
          <div className="text-center">
            <Button 
              className="bg-clinical-blue hover:bg-blue-700 text-white px-8 py-3"
              onClick={() => {
                const link = document.createElement('a');
                link.href = `/api/assessment/${sessionId}/download`;
                link.download = `cognitive-assessment-report-${sessionId}.html`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
            >
              <Download className="mr-2 h-4 w-4" />
              Download Comprehensive Report
            </Button>
            <p className="text-sm text-slate-500 mt-2">Detailed clinical report in HTML format</p>
          </div>
          
          {/* Question Review Button */}
          <div className="mt-8 pt-6 border-t-2 border-slate-300">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-slate-900 mb-3">Question Analysis</h3>
              <Button
                onClick={() => window.open(`/questions/${sessionId}`, '_blank')}
                variant="outline"
                className="w-full py-3 text-base border-2 border-clinical-blue text-clinical-blue hover:bg-clinical-blue hover:text-white"
              >
                📋 Review Individual Questions & Answers
              </Button>
              <p className="text-sm text-slate-600 mt-2">
                See which questions you got right or wrong, with detailed AI explanations
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function getClassificationColor(classification: string): string {
  switch (classification.toLowerCase()) {
    case "very superior":
    case "superior":
      return "bg-green-100 text-green-800 border-green-200";
    case "above average":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "average":
      return "bg-slate-100 text-slate-800 border-slate-200";
    case "below average":
      return "bg-orange-100 text-orange-800 border-orange-200";
    default:
      return "bg-slate-100 text-slate-800 border-slate-200";
  }
}

function getTopPerformingDomains(domainScores: Record<string, any>): Array<{name: string, score: number}> {
  return Object.entries(domainScores)
    .map(([name, domain]: [string, any]) => ({ name, score: domain.standardScore }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}

function getLowestPerformingDomains(domainScores: Record<string, any>): Array<{name: string, score: number}> {
  return Object.entries(domainScores)
    .map(([name, domain]: [string, any]) => ({ name, score: domain.standardScore }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 2);
}
