import React from 'react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Image, AlertTriangle } from 'lucide-react';

interface RecipeImageUploaderProps {
  onRecipeCreated: (recipe: any) => void | Promise<void>;
  onCancel: () => void;
}

/**
 * RecipeImageUploader
 *
 * Minimal placeholder implementation to satisfy existing RecipesManager wiring.
 * This does NOT implement image-to-recipe OCR yet; it only shows a message and
 * lets the user close the dialog. This keeps behavior stable while unblocking
 * the migration and build.
 */
export const RecipeImageUploader: React.FC<RecipeImageUploaderProps> = ({
  onCancel,
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Image className="w-5 h-5" />
          Import Recipe from Image
        </CardTitle>
        <CardDescription>
          Image-based recipe import is not yet available in this build. This
          placeholder component exists to complete the migration and avoid
          runtime/build errors.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-2 text-sm text-muted-foreground">
          <AlertTriangle className="w-4 h-4 mt-0.5 text-amber-500" />
          <p>
            You can still create and edit recipes manually. Once OCR support is
            restored, this area will allow uploading photos or PDFs of recipes
            and converting them into structured recipes.
          </p>
        </div>
        <div className="flex justify-end">
          <Button variant="outline" onClick={onCancel}>
            Close
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};



