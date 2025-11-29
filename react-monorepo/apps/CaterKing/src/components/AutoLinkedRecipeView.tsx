import React, { useState, useEffect } from 'react';
import { Recipe, Method } from '../types/PrepList';
import { recipeAutoLinkingService, HyperlinkResult } from '../services/recipeAutoLinkingService';
import { Card, Badge, Button, Modal } from '@react-monorepo/ui';
import { Video, Link2, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

interface AutoLinkedRecipeViewProps {
  recipe: Recipe;
  companyId: string;
  onMethodClick?: (method: Method) => void;
  showConfidence?: boolean;
}

interface LinkedSection {
  type: 'instruction' | 'ingredient';
  index: number;
  result: HyperlinkResult;
}

export const AutoLinkedRecipeView: React.FC<AutoLinkedRecipeViewProps> = ({
  recipe,
  companyId,
  onMethodClick,
  showConfidence = false
}) => {
  const [linkedInstructions, setLinkedInstructions] = useState<HyperlinkResult[]>([]);
  const [linkedIngredients, setLinkedIngredients] = useState<HyperlinkResult[]>([]);
  const [suggestedMethods, setSuggestedMethods] = useState<Method[]>([]);
  const [confidence, setConfidence] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState<Method | null>(null);
  const [showMethodModal, setShowMethodModal] = useState(false);

  useEffect(() => {
    analyzeAndLink();
  }, [recipe.id, companyId]);

  const analyzeAndLink = async () => {
    try {
      setLoading(true);
      
      const analysis = await recipeAutoLinkingService.analyzeRecipe(recipe, companyId);
      
      setLinkedInstructions(analysis.instructions);
      setLinkedIngredients(analysis.ingredients);
      setSuggestedMethods(analysis.suggestedMethods);
      setConfidence(analysis.confidence);

      // Save auto-links to database
      const allMatches = [
        ...analysis.instructions.flatMap(r => r.matches),
        ...analysis.ingredients.flatMap(r => r.matches)
      ];
      
      if (allMatches.length > 0) {
        await recipeAutoLinkingService.saveAutoLinks(recipe.id, allMatches, companyId);
      }
    } catch (error) {
      console.error('Error analyzing recipe:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMethodLinkClick = async (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    
    const target = e.currentTarget as HTMLElement;
    const methodId = target.getAttribute('data-method-id');
    
    if (!methodId) return;

    const method = recipeAutoLinkingService.getMethod(methodId, companyId);
    
    if (method) {
      setSelectedMethod(method);
      setShowMethodModal(true);
      onMethodClick?.(method);
    }
  };

  const renderLinkedText = (result: HyperlinkResult) => {
    return (
      <div 
        dangerouslySetInnerHTML={{ __html: result.linkedText }}
        onClick={handleMethodLinkClick}
        className="linked-text"
      />
    );
  };

  const getTotalLinks = () => {
    const instructionLinks = linkedInstructions.reduce((sum, r) => sum + r.matches.length, 0);
    const ingredientLinks = linkedIngredients.reduce((sum, r) => sum + r.matches.length, 0);
    return instructionLinks + ingredientLinks;
  };

  const getConfidenceColor = (conf: number) => {
    if (conf >= 0.8) return 'bg-green-100 text-green-800';
    if (conf >= 0.5) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const getConfidenceLabel = (conf: number) => {
    if (conf >= 0.8) return 'High';
    if (conf >= 0.5) return 'Medium';
    return 'Low';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2 text-blue-600" />
          <p className="text-gray-500">Analyzing recipe and linking methods...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Auto-Link Stats */}
      <Card className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link2 className="h-6 w-6 text-blue-600" />
            <div>
              <h3 className="font-semibold text-gray-900">Auto-Linked Methods</h3>
              <p className="text-sm text-gray-600">
                {getTotalLinks()} method{getTotalLinks() !== 1 ? 's' : ''} automatically linked
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {showConfidence && (
              <Badge className={getConfidenceColor(confidence)}>
                {getConfidenceLabel(confidence)} Confidence
              </Badge>
            )}
            
            <Button
              size="sm"
              variant="outline"
              onClick={analyzeAndLink}
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh Links
            </Button>
          </div>
        </div>
      </Card>

      {/* Suggested Methods */}
      {suggestedMethods.length > 0 && (
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Video className="h-5 w-5 text-blue-600" />
            Related Method Videos
          </h3>
          <div className="flex flex-wrap gap-2">
            {suggestedMethods.map(method => (
              <button
                key={method.id}
                onClick={() => {
                  setSelectedMethod(method);
                  setShowMethodModal(true);
                  onMethodClick?.(method);
                }}
                className="flex items-center gap-2 px-3 py-2 bg-white border rounded-lg hover:shadow-md transition-shadow"
              >
                {method.videoUrl && (
                  <Video className="h-4 w-4 text-blue-600" />
                )}
                <span className="text-sm font-medium text-gray-900">{method.name}</span>
                <span className="text-xs text-gray-500">
                  {method.difficultyLevel}
                </span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Recipe Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ingredients */}
        <Card className="p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Ingredients</h3>
          <ul className="space-y-2">
            {linkedIngredients.map((result, index) => (
              <li key={index} className="text-gray-700">
                {result.matches.length > 0 && (
                  <CheckCircle className="inline h-4 w-4 mr-2 text-green-600" />
                )}
                {renderLinkedText(result)}
              </li>
            ))}
          </ul>
        </Card>

        {/* Instructions */}
        <Card className="p-6 lg:col-span-2">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Instructions</h3>
          <ol className="space-y-4">
            {linkedInstructions.map((result, index) => (
              <li key={index} className="flex gap-3">
                <span className="flex-shrink-0 flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-700 font-semibold rounded-full">
                  {index + 1}
                </span>
                <div className="flex-1 pt-1">
                  {result.matches.length > 0 && (
                    <Badge variant="outline" className="mb-2">
                      <Video className="h-3 w-3 mr-1" />
                      {result.matches.length} method{result.matches.length !== 1 ? 's' : ''}
                    </Badge>
                  )}
                  <div className="text-gray-700">
                    {renderLinkedText(result)}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {/* Link Statistics */}
      {showConfidence && getTotalLinks() === 0 && (
        <Card className="p-4 bg-yellow-50 border-yellow-200">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-yellow-900 mb-1">No Methods Found</h4>
              <p className="text-sm text-yellow-800">
                No preparation methods were automatically linked to this recipe. 
                Consider adding more specific preparation terms in your instructions, 
                or manually create method videos that match this recipe's techniques.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Method Video Modal */}
      {showMethodModal && selectedMethod && (
        <Modal
          isOpen={showMethodModal}
          onClose={() => setShowMethodModal(false)}
          title={selectedMethod.name}
          size="lg"
        >
          <div className="space-y-4">
            {/* Video Player */}
            {selectedMethod.videoUrl && (
              <div className="bg-black rounded-lg overflow-hidden">
                <video
                  src={selectedMethod.videoUrl}
                  controls
                  className="w-full h-64 object-cover"
                />
              </div>
            )}

            {/* Method Details */}
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Description</h4>
              <p className="text-gray-600">{selectedMethod.description}</p>
            </div>

            {/* Instructions */}
            {selectedMethod.instructions && selectedMethod.instructions.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Steps</h4>
                <ol className="list-decimal list-inside space-y-1 text-gray-600">
                  {selectedMethod.instructions.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {/* Difficulty & Time */}
            <div className="flex items-center gap-4 pt-3 border-t">
              <Badge className={
                selectedMethod.difficultyLevel === 'beginner' ? 'bg-green-100 text-green-800' :
                selectedMethod.difficultyLevel === 'intermediate' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }>
                {selectedMethod.difficultyLevel}
              </Badge>
              {selectedMethod.estimatedTime && (
                <span className="text-sm text-gray-600">
                  ⏱️ {selectedMethod.estimatedTime} minutes
                </span>
              )}
            </div>
          </div>
        </Modal>
      )}

      <style>{`
        .linked-text a {
          transition: all 0.2s;
        }
        .linked-text a:hover {
          background-color: rgba(59, 130, 246, 0.1);
          padding: 2px 4px;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
};

export default AutoLinkedRecipeView;


