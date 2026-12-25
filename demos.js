/* Exemples vectoriels intégrés — Atelier Croquis
 * Toutes les étapes d'un même sujet partagent le même viewBox (0 0 600 600)
 * afin que la superposition photo et la grille de proportions s'alignent exactement.
 */
(function () {
  'use strict';

  function svgToDataUrl(inner) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">' +
      '<rect width="600" height="600" fill="#FFFFFF"/>' +
      inner +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* =========================================================================
   * DÉMO 1 : Guerrier Gaulois (style bande dessinée)
   * ========================================================================= */
  var G_CONSTRUCTION = function (stroke, opacity) {
    return (
      '<g fill="none" stroke="' + stroke + '" stroke-width="3" stroke-linecap="round" opacity="' + opacity + '">' +
      // Casque (dôme)
      '<ellipse cx="300" cy="180" rx="88" ry="60" stroke-dasharray="9 7"/>' +
      // Tête (ovale principal)
      '<ellipse cx="300" cy="240" rx="76" ry="74" stroke-dasharray="9 7"/>' +
      // Axes du visage
      '<line x1="300" y1="108" x2="300" y2="322" stroke-width="2" stroke-dasharray="5 6"/>' +
      '<line x1="212" y1="226" x2="388" y2="226" stroke-width="2" stroke-dasharray="5 6"/>' +
      // Torse
      '<ellipse cx="300" cy="378" rx="68" ry="76" stroke-dasharray="9 7"/>' +
      // Bras (guides simples)
      '<ellipse cx="216" cy="382" rx="22" ry="52" transform="rotate(14 216 382)" stroke-dasharray="8 6"/>' +
      '<ellipse cx="384" cy="382" rx="22" ry="52" transform="rotate(-14 384 382)" stroke-dasharray="8 6"/>' +
      // Mains
      '<circle cx="198" cy="436" r="16" stroke-dasharray="7 6"/>' +
      '<circle cx="402" cy="436" r="16" stroke-dasharray="7 6"/>' +
      // Jambes
      '<rect x="256" y="454" width="30" height="72" rx="14" stroke-dasharray="8 6"/>' +
      '<rect x="314" y="454" width="30" height="72" rx="14" stroke-dasharray="8 6"/>' +
      // Pieds
      '<ellipse cx="258" cy="536" rx="26" ry="12" stroke-dasharray="7 6"/>' +
      '<ellipse cx="342" cy="536" rx="26" ry="12" stroke-dasharray="7 6"/>' +
      '</g>'
    );
  };

  var G_SILHOUETTE = function (stroke, width) {
    return (
      '<g fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Dôme du casque + rebord
      '<path d="M 218 196 C 216 128, 384 128, 382 196"/>' +
      '<path d="M 208 198 Q 300 182 392 198 Q 396 212 384 214 Q 300 198 216 214 Q 204 212 208 198 Z"/>' +
      // Contour du visage + oreilles
      '<path d="M 224 212 C 210 212, 206 244, 224 248"/>' +
      '<path d="M 376 212 C 390 212, 394 244, 376 248"/>' +
      '<path d="M 224 214 C 220 278, 250 314, 300 314 C 350 314, 380 278, 376 214"/>' +
      // Buste / tunique
      '<path d="M 244 316 C 228 326, 208 358, 198 418 C 214 422, 224 418, 232 414 L 236 376 L 232 448 C 272 460, 328 460, 368 448 L 364 376 L 368 414 C 376 418, 386 422, 402 418 C 392 358, 372 326, 356 316 Q 300 330 244 316 Z"/>' +
      // Jambes / braies
      '<path d="M 250 454 L 248 514 Q 268 522 288 514 L 292 470 Q 300 468 308 470 L 312 514 Q 332 522 352 514 L 350 454"/>' +
      // Chaussures
      '<path d="M 284 516 L 284 536 Q 260 546 232 542 Q 224 534 242 524 L 254 516"/>' +
      '<path d="M 316 516 L 316 536 Q 340 546 368 542 Q 376 534 358 524 L 346 516"/>' +
      '</g>'
    );
  };

  var G_STRUCTURE = function (stroke, width) {
    return (
      '<g fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Ailes du casque
      '<path d="M 224 166 C 194 148, 162 118, 142 98 C 148 122, 162 140, 174 148 C 154 142, 144 134, 140 130 C 146 154, 166 172, 186 174 C 170 174, 162 170, 158 168 C 170 188, 198 194, 224 186"/>' +
      '<path d="M 376 166 C 406 148, 438 118, 458 98 C 452 122, 438 140, 426 148 C 446 142, 456 134, 460 130 C 454 154, 434 172, 414 174 C 430 174, 438 170, 442 168 C 430 188, 402 194, 376 186"/>' +
      // Gros nez rond
      '<path d="M 276 232 C 254 238, 250 268, 274 274 C 288 278, 312 278, 326 274 C 350 268, 346 238, 324 232"/>' +
      // Grande moustache gauloise tombante
      '<path d="M 278 273 C 254 272, 232 292, 232 316 C 248 310, 260 302, 270 296 C 266 308, 266 318, 270 324 C 282 312, 294 298, 300 288 C 306 298, 318 312, 330 324 C 334 318, 334 308, 330 296 C 340 302, 352 310, 368 316 C 368 292, 346 272, 322 273"/>' +
      '</g>'
    );
  };

  var G_DETAILS = function (stroke, width) {
    return (
      '<g fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Yeux expressifs
      '<ellipse cx="272" cy="224" rx="14" ry="18"/>' +
      '<ellipse cx="328" cy="224" rx="14" ry="18"/>' +
      '<circle cx="276" cy="226" r="5" fill="' + stroke + '"/>' +
      '<circle cx="324" cy="226" r="5" fill="' + stroke + '"/>' +
      // Sourcils
      '<path d="M 254 202 Q 272 194 288 202"/>' +
      '<path d="M 312 202 Q 328 194 346 202"/>' +
      // Mèches blondes sur les tempes
      '<path d="M 226 216 Q 214 234 222 252"/>' +
      '<path d="M 374 216 Q 386 234 378 252"/>' +
      // Ceinture large + grosse boucle ronde
      '<path d="M 234 402 Q 300 416 366 402"/>' +
      '<path d="M 232 426 Q 300 440 368 426"/>' +
      '<rect x="280" y="400" width="40" height="32" rx="10" fill="#FFFFFF"/>' +
      '<circle cx="300" cy="416" r="7"/>' +
      // Gourde accrochée sur la hanche
      '<path d="M 366 414 Q 386 420 390 444 Q 386 472 366 472 Q 350 470 352 446"/>' +
      '<path d="M 362 414 L 366 402 L 376 404 L 372 416"/>' +
      // Mains / poings simples
      '<path d="M 196 418 C 182 422, 180 444, 196 448 C 212 452, 220 436, 218 422"/>' +
      '<path d="M 404 418 C 418 422, 420 444, 404 448 C 388 452, 380 436, 382 422"/>' +
      // Lignes des braies + plis de la tunique
      '<line x1="274" y1="464" x2="270" y2="514"/>' +
      '<line x1="326" y1="464" x2="330" y2="514"/>' +
      // Détail plumes des ailes
      '<path d="M 218 172 L 168 134"/>' +
      '<path d="M 214 180 L 176 164"/>' +
      '<path d="M 382 172 L 432 134"/>' +
      '<path d="M 386 180 L 424 164"/>' +
      // Rivet central du casque
      '<line x1="300" y1="142" x2="300" y2="188"/>' +
      '</g>'
    );
  };

  var G_REFERENCE =
    // Ombre douce au sol
    '<ellipse cx="300" cy="548" rx="92" ry="14" fill="#EFE8DC"/>' +
    // Ailes blanches
    '<path d="M 224 166 C 194 148, 162 118, 142 98 C 148 122, 162 140, 174 148 C 154 142, 144 134, 140 130 C 146 154, 166 172, 186 174 C 170 174, 162 170, 158 168 C 170 188, 198 194, 224 186 Z" fill="#FFFFFF" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M 376 166 C 406 148, 438 118, 458 98 C 452 122, 438 140, 426 148 C 446 142, 456 134, 460 130 C 454 154, 434 172, 414 174 C 430 174, 438 170, 442 168 C 430 188, 402 194, 376 186 Z" fill="#FFFFFF" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Chaussures brunes
    '<path d="M 284 514 L 284 536 Q 260 546 232 542 Q 224 534 242 524 L 254 514 Z" fill="#8B4A2B" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M 316 514 L 316 536 Q 340 546 368 542 Q 376 534 358 524 L 346 514 Z" fill="#8B4A2B" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Braies rouges
    '<path d="M 250 450 L 248 514 Q 268 522 288 514 L 292 470 Q 300 468 308 470 L 312 514 Q 332 522 352 514 L 350 450 Z" fill="#DC2626" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Bras (peau)
    '<path d="M 224 334 L 198 418 L 222 422 L 244 356 Z" fill="#FBD3B3" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M 376 334 L 402 418 L 378 422 L 356 356 Z" fill="#FBD3B3" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Mains
    '<circle cx="201" cy="434" r="16" fill="#FBD3B3" stroke="#1F1C18" stroke-width="4"/>' +
    '<circle cx="399" cy="434" r="16" fill="#FBD3B3" stroke="#1F1C18" stroke-width="4"/>' +
    // Tunique noire
    '<path d="M 244 316 C 228 326, 214 348, 206 376 L 236 378 L 232 448 C 272 460, 328 460, 368 448 L 364 378 L 394 376 C 386 348, 372 326, 356 316 Q 300 330 244 316 Z" fill="#2A2725" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Gourde
    '<path d="M 366 414 Q 386 420 390 444 Q 386 472 366 472 Q 350 470 352 446 Z" fill="#D9A86C" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Ceinture verte + boucle dorée
    '<path d="M 234 402 Q 300 416 366 402 L 368 426 Q 300 440 232 426 Z" fill="#2E7D32" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="280" y="400" width="40" height="32" rx="10" fill="#FACC15" stroke="#1F1C18" stroke-width="4"/>' +
    '<circle cx="300" cy="416" r="7" fill="#D97706" stroke="#1F1C18" stroke-width="3"/>' +
    // Visage & oreilles
    '<circle cx="218" cy="230" r="14" fill="#FBD3B3" stroke="#1F1C18" stroke-width="4"/>' +
    '<circle cx="382" cy="230" r="14" fill="#FBD3B3" stroke="#1F1C18" stroke-width="4"/>' +
    '<path d="M 224 214 C 220 278, 250 314, 300 314 C 350 314, 380 278, 376 214 Z" fill="#FBD3B3" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Mèches blondes
    '<path d="M 226 216 Q 212 234 224 252 Q 230 238 232 216 Z" fill="#FACC15" stroke="#1F1C18" stroke-width="3"/>' +
    '<path d="M 374 216 Q 388 234 376 252 Q 370 238 368 216 Z" fill="#FACC15" stroke="#1F1C18" stroke-width="3"/>' +
    // Casque gris métal
    '<path d="M 218 196 C 216 128, 384 128, 382 196 Z" fill="#9CA3AF" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M 254 176 C 266 156, 286 150, 300 150" fill="none" stroke="#E5E7EB" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M 208 198 Q 300 182 392 198 Q 396 212 384 214 Q 300 198 216 214 Q 204 212 208 198 Z" fill="#D1D5DB" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    '<line x1="300" y1="142" x2="300" y2="188" stroke="#4B5563" stroke-width="3" stroke-linecap="round"/>' +
    // Yeux
    '<ellipse cx="272" cy="224" rx="14" ry="18" fill="#FFFFFF" stroke="#1F1C18" stroke-width="3.5"/>' +
    '<ellipse cx="328" cy="224" rx="14" ry="18" fill="#FFFFFF" stroke="#1F1C18" stroke-width="3.5"/>' +
    '<circle cx="276" cy="226" r="5" fill="#1F1C18"/>' +
    '<circle cx="324" cy="226" r="5" fill="#1F1C18"/>' +
    '<path d="M 254 202 Q 272 194 288 202" fill="none" stroke="#1F1C18" stroke-width="3.5" stroke-linecap="round"/>' +
    '<path d="M 312 202 Q 328 194 346 202" fill="none" stroke="#1F1C18" stroke-width="3.5" stroke-linecap="round"/>' +
    // Moustache blonde
    '<path d="M 278 273 C 254 272, 232 292, 232 316 C 248 310, 260 302, 270 296 C 266 308, 266 318, 270 324 C 282 312, 294 298, 300 288 C 306 298, 318 312, 330 324 C 334 318, 334 308, 330 296 C 340 302, 352 310, 368 316 C 368 292, 346 272, 322 273 Z" fill="#FACC15" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Nez rond
    '<path d="M 276 232 C 254 238, 250 268, 274 274 C 288 278, 312 278, 326 274 C 350 268, 346 238, 324 232 Z" fill="#F7BFA0" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>';

  /* =========================================================================
   * DÉMO 2 : Chat assis
   * ========================================================================= */
  var C_CONSTRUCTION = function (stroke, opacity) {
    return (
      '<g fill="none" stroke="' + stroke + '" stroke-width="3" stroke-linecap="round" opacity="' + opacity + '">' +
      // Tête ronde
      '<circle cx="290" cy="204" r="82" stroke-dasharray="9 7"/>' +
      // Axes du visage
      '<line x1="290" y1="112" x2="290" y2="300" stroke-width="2" stroke-dasharray="5 6"/>' +
      '<line x1="196" y1="208" x2="384" y2="208" stroke-width="2" stroke-dasharray="5 6"/>' +
      // Corps en poire / ovale
      '<ellipse cx="290" cy="396" rx="102" ry="120" stroke-dasharray="9 7"/>' +
      // Oreilles (triangles guides)
      '<path d="M 222 152 L 210 92 L 266 132" stroke-dasharray="8 6"/>' +
      '<path d="M 358 152 L 370 92 L 314 132" stroke-dasharray="8 6"/>' +
      // Base de la queue
      '<path d="M 378 486 C 460 478, 498 408, 464 342 C 450 316, 424 316, 422 338" stroke-dasharray="8 6"/>' +
      '</g>'
    );
  };

  var C_SILHOUETTE = function (stroke, width) {
    return (
      '<g fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Oreilles et crâne
      '<path d="M 222 162 C 216 138, 210 108, 214 92 C 228 96, 250 112, 266 128 Q 290 122 314 128 C 330 112, 352 96, 366 92 C 370 108, 364 138, 358 162"/>' +
      // Joues
      '<path d="M 222 162 C 198 194, 204 252, 240 278"/>' +
      '<path d="M 358 162 C 382 194, 376 252, 340 278"/>' +
      // Contour du corps assis
      '<path d="M 240 278 C 196 322, 178 406, 198 484 C 204 510, 224 518, 252 518 L 328 518 C 356 518, 376 510, 382 484 C 402 406, 384 322, 340 278"/>' +
      // Queue enroulée épaisse
      '<path d="M 378 498 C 468 490, 514 414, 476 340 C 464 316, 434 318, 432 340 C 430 356, 444 360, 452 356 C 474 404, 440 458, 384 468"/>' +
      '</g>'
    );
  };

  var C_STRUCTURE = function (stroke, width) {
    return (
      '<g fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Intérieur des oreilles
      '<path d="M 228 148 C 224 130, 222 114, 224 108 C 234 112, 246 122, 256 134"/>' +
      '<path d="M 352 148 C 356 130, 358 114, 356 108 C 346 112, 334 122, 324 134"/>' +
      // Collier doux
      '<path d="M 238 278 Q 290 302 342 278"/>' +
      // Pattes avant posées côte à côte
      '<path d="M 254 366 L 246 498 C 232 498, 228 516, 248 518 L 274 518 C 288 518, 286 498, 276 494 L 284 388"/>' +
      '<path d="M 326 366 L 334 498 C 348 498, 352 516, 332 518 L 306 518 C 292 518, 294 498, 304 494 L 296 388"/>' +
      // Plastron en fourrure
      '<path d="M 262 308 Q 274 344 290 356 Q 306 344 318 308"/>' +
      '</g>'
    );
  };

  var C_DETAILS = function (stroke, width) {
    return (
      '<g fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Yeux en amande
      '<ellipse cx="256" cy="202" rx="16" ry="18"/>' +
      '<ellipse cx="324" cy="202" rx="16" ry="18"/>' +
      '<ellipse cx="256" cy="204" rx="7" ry="11" fill="' + stroke + '"/>' +
      '<ellipse cx="324" cy="204" rx="7" ry="11" fill="' + stroke + '"/>' +
      '<circle cx="252" cy="198" r="4" fill="#FFFFFF" stroke="none"/>' +
      '<circle cx="320" cy="198" r="4" fill="#FFFFFF" stroke="none"/>' +
      // Truffe en triangle arrondi
      '<path d="M 280 228 Q 290 222 300 228 Q 296 240 290 242 Q 284 240 280 228 Z" fill="' + stroke + '"/>' +
      // Bouche en « w »
      '<path d="M 290 242 L 290 249"/>' +
      '<path d="M 290 249 Q 278 262 266 250"/>' +
      '<path d="M 290 249 Q 302 262 314 250"/>' +
      // Moustaches
      '<path d="M 232 232 L 176 220"/>' +
      '<path d="M 230 244 L 172 246"/>' +
      '<path d="M 234 254 L 182 270"/>' +
      '<path d="M 348 232 L 404 220"/>' +
      '<path d="M 350 244 L 408 246"/>' +
      '<path d="M 346 254 L 398 270"/>' +
      // Petites griffes / orteils
      '<line x1="252" y1="504" x2="252" y2="516"/>' +
      '<line x1="266" y1="504" x2="266" y2="516"/>' +
      '<line x1="314" y1="504" x2="314" y2="516"/>' +
      '<line x1="328" y1="504" x2="328" y2="516"/>' +
      // Rayures tigrées front + flancs + queue
      '<path d="M 290 132 L 290 156"/>' +
      '<path d="M 272 136 L 278 158"/>' +
      '<path d="M 308 136 L 302 158"/>' +
      '<path d="M 196 392 Q 214 398 228 394"/>' +
      '<path d="M 190 420 Q 212 426 228 422"/>' +
      '<path d="M 384 392 Q 366 398 352 394"/>' +
      '<path d="M 390 420 Q 368 426 352 422"/>' +
      '<path d="M 464 416 L 484 424"/>' +
      '<path d="M 452 448 L 470 462"/>' +
      '</g>'
    );
  };

  var C_REFERENCE =
    // Ombre au sol
    '<ellipse cx="300" cy="524" rx="128" ry="16" fill="#EFE8DC"/>' +
    // Queue
    '<path d="M 378 498 C 468 490, 514 414, 476 340 C 464 316, 434 318, 432 340 C 430 356, 444 360, 452 356 C 474 404, 440 458, 384 468 Z" fill="#E68A47" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Corps
    '<path d="M 240 278 C 196 322, 178 406, 198 484 C 204 510, 224 518, 252 518 L 328 518 C 356 518, 376 510, 382 484 C 402 406, 384 322, 340 278 Z" fill="#E68A47" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Ventre crème
    '<path d="M 248 308 Q 290 364 332 308 C 334 364, 336 446, 332 516 L 248 516 C 244 446, 246 364, 248 308 Z" fill="#FFF3E0"/>' +
    // Rayures flancs
    '<path d="M 196 392 Q 214 398 228 394" fill="none" stroke="#B45309" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M 190 420 Q 212 426 228 422" fill="none" stroke="#B45309" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M 384 392 Q 366 398 352 394" fill="none" stroke="#B45309" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M 390 420 Q 368 426 352 422" fill="none" stroke="#B45309" stroke-width="6" stroke-linecap="round"/>' +
    // Pattes avant
    '<path d="M 254 366 L 246 498 C 232 498, 228 516, 248 518 L 274 518 C 288 518, 286 498, 276 494 L 284 388" fill="#FFF3E0" stroke="#1F1C18" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M 326 366 L 334 498 C 348 498, 352 516, 332 518 L 306 518 C 292 518, 294 498, 304 494 L 296 388" fill="#FFF3E0" stroke="#1F1C18" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<line x1="252" y1="504" x2="252" y2="516" stroke="#1F1C18" stroke-width="3" stroke-linecap="round"/>' +
    '<line x1="266" y1="504" x2="266" y2="516" stroke="#1F1C18" stroke-width="3" stroke-linecap="round"/>' +
    '<line x1="314" y1="504" x2="314" y2="516" stroke="#1F1C18" stroke-width="3" stroke-linecap="round"/>' +
    '<line x1="328" y1="504" x2="328" y2="516" stroke="#1F1C18" stroke-width="3" stroke-linecap="round"/>' +
    // Tête + oreilles
    '<path d="M 222 162 C 216 138, 210 108, 214 92 C 228 96, 250 112, 266 128 Q 290 122 314 128 C 330 112, 352 96, 366 92 C 370 108, 364 138, 358 162 C 382 194, 376 252, 340 278 Q 290 300 240 278 C 204 252, 198 194, 222 162 Z" fill="#E68A47" stroke="#1F1C18" stroke-width="4" stroke-linejoin="round"/>' +
    // Intérieur rose des oreilles
    '<path d="M 228 148 C 224 130, 222 114, 224 108 C 234 112, 246 122, 256 134 Z" fill="#FBCFE8" stroke="#1F1C18" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M 352 148 C 356 130, 358 114, 356 108 C 346 112, 334 122, 324 134 Z" fill="#FBCFE8" stroke="#1F1C18" stroke-width="3" stroke-linejoin="round"/>' +
    // Rayures front
    '<path d="M 290 132 L 290 156" stroke="#B45309" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M 272 136 L 278 158" stroke="#B45309" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M 308 136 L 302 158" stroke="#B45309" stroke-width="5" stroke-linecap="round"/>' +
    // Museau crème
    '<ellipse cx="290" cy="242" rx="42" ry="26" fill="#FFF3E0"/>' +
    // Yeux verts
    '<ellipse cx="256" cy="202" rx="16" ry="18" fill="#86EFAC" stroke="#1F1C18" stroke-width="3.5"/>' +
    '<ellipse cx="324" cy="202" rx="16" ry="18" fill="#86EFAC" stroke="#1F1C18" stroke-width="3.5"/>' +
    '<ellipse cx="256" cy="204" rx="7" ry="11" fill="#1F1C18"/>' +
    '<ellipse cx="324" cy="204" rx="7" ry="11" fill="#1F1C18"/>' +
    '<circle cx="252" cy="198" r="4" fill="#FFFFFF"/>' +
    '<circle cx="320" cy="198" r="4" fill="#FFFFFF"/>' +
    // Truffe rose et bouche
    '<path d="M 280 228 Q 290 222 300 228 Q 296 240 290 242 Q 284 240 280 228 Z" fill="#F472B6" stroke="#1F1C18" stroke-width="2.5"/>' +
    '<path d="M 290 242 L 290 249 M 290 249 Q 278 262 266 250 M 290 249 Q 302 262 314 250" fill="none" stroke="#1F1C18" stroke-width="3" stroke-linecap="round"/>' +
    // Moustaches
    '<path d="M 232 232 L 176 220 M 230 244 L 172 246 M 234 254 L 182 270 M 348 232 L 404 220 M 350 244 L 408 246 M 346 254 L 398 270" fill="none" stroke="#1F1C18" stroke-width="2.5" stroke-linecap="round"/>' +
    // Rayures queue
    '<path d="M 464 416 L 484 424 M 452 448 L 470 462" fill="none" stroke="#B45309" stroke-width="6" stroke-linecap="round"/>';

  window.CROQUIS_DEMOS = {
    gaulois: {
      id: 'gaulois',
      shortTitle: 'Guerrier Gaulois',
      subject: 'Guerrier Gaulois (style BD)',
      subjectCategory: 'Personnage de bande dessinée',
      proportionTip:
        'Un personnage BD petit et comique a une grosse tête : la hauteur tête + casque représente presque la moitié du personnage entier.',
      referenceImage: svgToDataUrl(G_REFERENCE),
      highlightColor: 'red',
      steps: [
        {
          stepNumber: 1,
          phase: 'construction',
          title: 'Formes de base et axes',
          instruction:
            'Trace légèrement deux grands ovales superposés pour la tête et le torse, un dôme pour le casque, puis de simples tubes pour les bras et les jambes. Ajoute la croix du visage pour centrer les yeux et le nez.',
          newElements: ['Ovale de la tête', 'Dôme du casque', 'Axes du visage', 'Torse et membres'],
          tip: 'N’appuie pas sur le crayon ! Ces traits servent de squelette et seront gommés à la fin.',
          imageUrl: svgToDataUrl(G_CONSTRUCTION('#2563EB', '0.95'))
        },
        {
          stepNumber: 2,
          phase: 'silhouette',
          title: 'Silhouette extérieure',
          instruction:
            'En t’appuyant sur les guides bleus (maintenant estompés), dessine le contour continu du casque avec son rebord, les joues rondes, les oreilles, la tunique, les jambes et les chaussures.',
          newElements: ['Rebord du casque', 'Contour du visage', 'Tunique et manches', 'Jambes et chaussures'],
          tip: 'Garde les formes souples et arrondies : dans la BD franco-belge, les courbes donnent vie au personnage.',
          imageUrl: svgToDataUrl(G_CONSTRUCTION('#CBD5E1', '0.75') + G_SILHOUETTE('#DC2626', '4.2'))
        },
        {
          stepNumber: 3,
          phase: 'structure',
          title: 'Ailes, nez et moustache',
          instruction:
            'Ajoute les trois signatures visuelles du personnage : les petites ailes blanches de chaque côté du casque, le gros nez rond posé sur l’axe central et la grande moustache tombante.',
          newElements: ['Ailes du casque', 'Gros nez rond', 'Moustache gauloise'],
          tip: 'Dessine d’abord le nez, puis fais partir les deux courbes de la moustache juste en dessous.',
          imageUrl: svgToDataUrl(
            G_CONSTRUCTION('#E5E7EB', '0.55') +
              G_SILHOUETTE('#4B5563', '3.5') +
              G_STRUCTURE('#DC2626', '4.2')
          )
        },
        {
          stepNumber: 4,
          phase: 'details',
          title: 'Visage et accessoires',
          instruction:
            'Place les grands yeux ovales serrés au-dessus du nez, les sourcils, les mèches de cheveux, les mains fermées, la ceinture avec sa grosse boucle ronde et la gourde sur la hanche.',
          newElements: ['Yeux et sourcils', 'Mèches latérales', 'Ceinture et boucle', 'Gourde et mains'],
          tip: 'Rapprocher les pupilles du nez donne instantanément un regard malicieux et concentré.',
          imageUrl: svgToDataUrl(
            G_SILHOUETTE('#374151', '3.4') +
              G_STRUCTURE('#374151', '3.4') +
              G_DETAILS('#DC2626', '3.8')
          )
        },
        {
          stepNumber: 5,
          phase: 'final',
          title: 'Encrage final propre',
          instruction:
            'Repasse tous les traits définitifs au feutre noir fin en une ligne sûre et fluide, puis gomme délicatement les formes de construction. Ton dessin est prêt à être colorié !',
          newElements: ['Trait noir définitif', 'Nettoyage des guides'],
          tip: 'Commence par encrer le haut (casque et visage) puis descends vers les pieds pour éviter de frotter l’encre fraîche.',
          imageUrl: svgToDataUrl(
            G_SILHOUETTE('#111827', '4') +
              G_STRUCTURE('#111827', '4') +
              G_DETAILS('#111827', '3.4')
          )
        }
      ]
    },

    chat: {
      id: 'chat',
      shortTitle: 'Chat assis',
      subject: 'Chat assis',
      subjectCategory: 'Animal',
      proportionTip:
        'La tête est un cercle presque aussi large que le haut du corps. Le corps en forme de poire mesure environ une fois et demie la hauteur de la tête.',
      referenceImage: svgToDataUrl(C_REFERENCE),
      highlightColor: 'red',
      steps: [
        {
          stepNumber: 1,
          phase: 'construction',
          title: 'Cercles de base et axes',
          instruction:
            'Commence par un grand cercle pour la tête, un ovale plus large dessous pour le corps assis, deux triangles pour les oreilles et une courbe souple sur la droite pour guider la queue.',
          newElements: ['Cercle de la tête', 'Ovale du corps', 'Triangles des oreilles', 'Axe de la queue'],
          tip: 'Trace la ligne verticale au milieu de la tête : elle t’aidera à placer le museau bien symétrique.',
          imageUrl: svgToDataUrl(C_CONSTRUCTION('#2563EB', '0.95'))
        },
        {
          stepNumber: 2,
          phase: 'silhouette',
          title: 'Silhouette et queue enroulée',
          instruction:
            'Relie les formes en dessinant le contour arrondi des oreilles, des joues, du dos et de la base assise, puis épaissis la queue qui remonte en s’enroulant sur le côté.',
          newElements: ['Contour des oreilles', 'Joues et flancs', 'Queue enroulée'],
          tip: 'Élargis légèrement les joues sur les côtés pour obtenir une silhouette de chat douce et expressive.',
          imageUrl: svgToDataUrl(C_CONSTRUCTION('#CBD5E1', '0.75') + C_SILHOUETTE('#DC2626', '4.2'))
        },
        {
          stepNumber: 3,
          phase: 'structure',
          title: 'Pattes avant et plastron',
          instruction:
            'Ajoute l’intérieur des oreilles, la ligne du cou, le petit plastron en V sur le poitrail et les deux pattes avant verticales posées côte à côte.',
          newElements: ['Intérieur des oreilles', 'Pattes avant', 'Plastron du poitrail'],
          tip: 'Les pattes se resserrent très légèrement vers le sol avant de s’élargir en petits coussinets ronds.',
          imageUrl: svgToDataUrl(
            C_CONSTRUCTION('#E5E7EB', '0.55') +
              C_SILHOUETTE('#4B5563', '3.5') +
              C_STRUCTURE('#DC2626', '4.2')
          )
        },
        {
          stepNumber: 4,
          phase: 'details',
          title: 'Expression et rayures',
          instruction:
            'Dessine les yeux en amande avec un petit reflet blanc, la truffe triangulaire, la bouche en forme de « w », les moustaches, les traits des pattes et quelques rayures tigrées.',
          newElements: ['Yeux et reflets', 'Truffe et bouche', 'Moustaches', 'Rayures tigrées'],
          tip: 'Laisse un petit rond blanc dans chaque pupille : c’est ce reflet qui donne tout de suite un regard vivant.',
          imageUrl: svgToDataUrl(
            C_SILHOUETTE('#374151', '3.4') +
              C_STRUCTURE('#374151', '3.4') +
              C_DETAILS('#DC2626', '3.6')
          )
        },
        {
          stepNumber: 5,
          phase: 'final',
          title: 'Encrage final propre',
          instruction:
            'Repasse l’ensemble du chat au feutre noir net, puis gomme les cercles de construction. Tu obtiens un dessin clair, facile à recopier ou à colorier en roux, gris ou noir.',
          newElements: ['Trait noir définitif', 'Nettoyage des guides'],
          tip: 'Fais les moustaches d’un seul geste rapide et léger pour qu’elles soient fines et naturelles.',
          imageUrl: svgToDataUrl(
            C_SILHOUETTE('#111827', '4') +
              C_STRUCTURE('#111827', '4') +
              C_DETAILS('#111827', '3.2')
          )
        }
      ]
    }
  };

  /* ==================== Modèles d'atelier pour le Chat IA ==================== */
  function buildCuratedTutorial(def, highlightColor) {
    var hlHex = highlightColor === 'blue' ? '#2563EB' : '#DC2626';
    var hlColor = highlightColor === 'blue' ? 'blue' : 'red';
    return {
      id: 'curated_' + def.id + '_' + Date.now(),
      isDemo: false,
      fromChat: true,
      isCurated: true,
      renderMode: 'vector',
      subject: def.subject,
      subjectCategory: def.subjectCategory,
      proportionTip: def.proportionTip,
      referenceImage: svgToDataUrl(def.reference),
      highlightColor: hlColor,
      assistantReply: def.assistantReply,
      steps: [
        {
          stepNumber: 1,
          phase: 'construction',
          title: def.titles[0],
          instruction: def.instructions[0],
          newElements: def.elements[0],
          tip: def.tips[0],
          imageUrl: svgToDataUrl(def.construction('#2563EB', '0.95'))
        },
        {
          stepNumber: 2,
          phase: 'silhouette',
          title: def.titles[1],
          instruction: def.instructions[1],
          newElements: def.elements[1],
          tip: def.tips[1],
          imageUrl: svgToDataUrl(def.construction('#CBD5E1', '0.72') + def.silhouette(hlHex, '4.2'))
        },
        {
          stepNumber: 3,
          phase: 'structure',
          title: def.titles[2],
          instruction: def.instructions[2],
          newElements: def.elements[2],
          tip: def.tips[2],
          imageUrl: svgToDataUrl(
            def.construction('#E5E7EB', '0.45') +
              def.silhouette('#4B5563', '3.5') +
              def.structure(hlHex, '4.2')
          )
        },
        {
          stepNumber: 4,
          phase: 'details',
          title: def.titles[3],
          instruction: def.instructions[3],
          newElements: def.elements[3],
          tip: def.tips[3],
          imageUrl: svgToDataUrl(
            def.silhouette('#374151', '3.4') +
              def.structure('#374151', '3.4') +
              def.details(hlHex, '3.8')
          )
        },
        {
          stepNumber: 5,
          phase: 'final',
          title: def.titles[4],
          instruction: def.instructions[4],
          newElements: def.elements[4],
          tip: def.tips[4],
          imageUrl: svgToDataUrl(
            def.silhouette('#111827', '4') +
              def.structure('#111827', '3.8') +
              def.details('#111827', '3.3')
          )
        }
      ]
    };
  }

  /* ---- 1. Renard endormi (roulé en boule) ---- */
  var FOX_CONSTRUCTION = function (stroke, opacity) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="2.8" stroke-linecap="round" opacity="' + opacity + '">' +
      '<ellipse cx="322" cy="346" rx="164" ry="118" stroke-dasharray="9 7"/>' +
      '<ellipse cx="222" cy="316" rx="82" ry="70" transform="rotate(-12 222 316)" stroke-dasharray="9 7"/>' +
      '<polygon points="154,266 138,166 210,236" stroke-dasharray="8 6"/>' +
      '<polygon points="224,242 260,152 288,248" stroke-dasharray="8 6"/>' +
      '<path d="M 484 342 C 510 434, 412 496, 266 472 C 216 464, 186 432, 198 398" stroke-dasharray="8 6"/>' +
      '<line x1="202" y1="262" x2="238" y2="378" stroke-width="2" stroke-dasharray="5 6"/>' +
      '<line x1="150" y1="322" x2="294" y2="312" stroke-width="2" stroke-dasharray="5 6"/>' +
      '</g>';
  };
  var FOX_SILHOUETTE = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Oreilles pointues + crâne + joue gauche
      '<path d="M 152 268 C 142 222, 134 184, 144 166 C 158 172, 190 202, 212 238"/>' +
      '<path d="M 212 238 Q 224 234 236 236"/>' +
      '<path d="M 232 236 C 244 196, 256 164, 266 154 C 280 166, 294 210, 296 254"/>' +
      // Dos arrondi qui descend vers la croupe
      '<path d="M 296 254 C 386 226, 480 264, 488 344 C 492 384, 478 418, 454 440"/>' +
      // Grande queue touffue qui s'enroule devant jusqu'au museau
      '<path d="M 454 440 C 422 476, 356 492, 266 476 C 204 466, 166 436, 168 408 C 170 384, 196 368, 224 374"/>' +
      // Joue droite duveteuse -> museau pointu -> front gauche
      '<path d="M 152 268 C 136 292, 128 320, 146 334 C 138 342, 142 356, 158 358 C 174 378, 206 392, 238 386 C 268 382, 290 364, 302 346"/>' +
      '</g>';
  };
  var FOX_STRUCTURE = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Intérieur des oreilles
      '<path d="M 158 248 C 152 216, 148 194, 152 184 C 166 192, 184 212, 198 236"/>' +
      '<path d="M 248 236 C 254 206, 260 182, 266 174 C 274 186, 282 214, 284 242"/>' +
      // Dessus de la queue touffue posée devant le corps
      '<path d="M 454 440 C 446 408, 412 384, 358 382 C 304 380, 260 388, 224 374"/>' +
      // Pointe blanche de la queue (séparation en zig-zag doux)
      '<path d="M 248 380 L 236 404 L 254 416 L 234 438 L 248 470"/>' +
      // Courbe des joues blanches du renard
      '<path d="M 156 322 Q 190 330 208 356 Q 222 332 252 324 Q 272 320 296 332"/>' +
      // Séparation douce entre la tête et la patte/ventre repliés
      '<path d="M 302 346 C 324 326, 356 318, 386 330"/>' +
      '<path d="M 262 372 Q 282 362 308 370"/>' +
      '</g>';
  };
  var FOX_DETAILS = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Yeux fermés paisibles (arcs doux)
      '<path d="M 176 306 Q 190 318 206 306"/>' +
      '<path d="M 232 300 Q 248 312 264 298"/>' +
      // Petits cils calmes
      '<path d="M 176 306 L 171 312 M 264 298 L 270 303"/>' +
      // Truffe noire pleine et arrondie près de la queue
      '<ellipse cx="220" cy="348" rx="13" ry="9" fill="' + stroke + '"/>' +
      // Petit sourire paisible
      '<path d="M 220 357 Q 212 366 202 362 M 220 357 Q 228 366 238 361"/>' +
      // Touffes de poils (dos, hanche, queue)
      '<path d="M 340 248 Q 352 246 362 252 M 384 260 Q 396 262 406 270"/>' +
      '<path d="M 412 322 Q 428 326 436 338 M 426 352 Q 438 358 442 370"/>' +
      '<path d="M 304 422 Q 332 426 358 418 M 322 446 Q 352 448 380 438"/>' +
      // Petits griffes/coussinets de la patte rentrée
      '<path d="M 278 368 L 276 376 M 292 368 L 290 377"/>' +
      // Petits "z" de sommeil dessinés à main levée
      '<path d="M 118 232 L 136 232 L 118 250 L 136 250"/>' +
      '<path d="M 94 196 L 118 196 L 94 220 L 118 220"/>' +
      '</g>';
  };
  var FOX_REFERENCE =
    '<g stroke="#1F1C18" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
    // Corps & queue
    '<path d="M 296 254 C 386 226, 480 264, 488 344 C 492 384, 478 418, 454 440 C 422 476, 356 492, 266 476 C 204 466, 166 436, 168 408 C 170 384, 196 368, 224 374 C 260 388, 304 380, 358 382 C 412 384, 446 408, 454 440 Z" fill="#D96B27"/>' +
    // Corps roulé (dos)
    '<path d="M 296 254 C 386 226, 480 264, 488 344 C 488 384, 476 418, 454 440 C 446 408, 412 384, 358 382 C 304 380, 260 388, 224 374 L 224 300 Z" fill="#E67E35"/>' +
    // Pointe blanche queue
    '<path d="M 248 380 L 236 404 L 254 416 L 234 438 L 248 470 C 198 462, 166 434, 168 408 C 170 384, 196 368, 224 374 Z" fill="#FFF7ED"/>' +
    // Tête et oreilles
    '<path d="M 152 268 C 142 222, 134 184, 144 166 C 158 172, 190 202, 212 238 Q 224 234 236 236 L 232 236 C 244 196, 256 164, 266 154 C 280 166, 294 210, 296 254 C 312 288, 314 328, 302 346 C 290 364, 268 382, 238 386 C 206 392, 174 378, 158 358 C 142 356, 138 342, 146 334 C 128 320, 136 292, 152 268 Z" fill="#E67E35"/>' +
    // Joues blanches
    '<path d="M 156 322 Q 190 330 208 356 Q 222 332 252 324 Q 272 320 296 332 C 292 362, 268 382, 238 386 C 206 392, 174 378, 158 358 C 142 356, 138 342, 146 334 Z" fill="#FFF7ED"/>' +
    // Intérieur oreilles
    '<path d="M 158 248 C 152 216, 148 194, 152 184 C 166 192, 184 212, 198 236 Z" fill="#3F2E26"/>' +
    '<path d="M 248 236 C 254 206, 260 182, 266 174 C 274 186, 282 214, 284 242 Z" fill="#3F2E26"/>' +
    '</g>' +
    FOX_DETAILS('#1F1C18', '3.5');

  /* ---- 2. Dragon mignon (assis) ---- */
  var DRA_CONSTRUCTION = function (stroke, opacity) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="2.8" stroke-linecap="round" opacity="' + opacity + '">' +
      '<ellipse cx="268" cy="212" rx="84" ry="70" stroke-dasharray="9 7"/>' +
      '<ellipse cx="288" cy="368" rx="92" ry="96" stroke-dasharray="9 7"/>' +
      '<circle cx="192" cy="232" r="32" stroke-dasharray="8 6"/>' +
      '<polygon points="348,300 462,216 446,356" stroke-dasharray="8 6"/>' +
      '<path d="M 374 426 C 452 442, 496 392, 490 342" stroke-dasharray="8 6"/>' +
      '<ellipse cx="234" cy="468" rx="34" ry="20" stroke-dasharray="7 6"/>' +
      '<ellipse cx="332" cy="472" rx="34" ry="20" stroke-dasharray="7 6"/>' +
      '<line x1="264" y1="138" x2="264" y2="288" stroke-width="2" stroke-dasharray="5 6"/>' +
      '<line x1="184" y1="208" x2="352" y2="208" stroke-width="2" stroke-dasharray="5 6"/>' +
      '</g>';
  };
  var DRA_SILHOUETTE = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Tête + museau + cornes
      '<path d="M 224 156 C 216 122, 224 102, 238 106 C 240 120, 246 138, 250 146"/>' +
      '<path d="M 284 146 C 292 118, 306 98, 322 104 C 318 122, 314 142, 312 156"/>' +
      '<path d="M 224 156 Q 268 134 312 156 C 350 176, 356 226, 332 262 C 322 276, 308 282, 294 282"/>' +
      '<path d="M 224 156 C 192 170, 174 198, 166 218 C 154 228, 156 256, 178 264 C 204 274, 226 276, 246 280"/>' +
      // Dos, corps assis et pattes
      '<path d="M 246 280 C 212 310, 198 368, 212 426"/>' +
      '<path d="M 212 426 C 198 446, 198 476, 226 482 L 266 482 C 280 482, 284 468, 276 456"/>' +
      '<path d="M 276 456 Q 292 462 308 456"/>' +
      '<path d="M 308 456 C 300 470, 306 486, 324 486 L 362 486 C 384 486, 386 454, 368 434"/>' +
      // Queue courbée avec pique en cœur
      '<path d="M 368 434 C 424 436, 476 408, 488 358"/>' +
      '<path d="M 378 398 C 414 398, 452 380, 466 346"/>' +
      '<path d="M 488 358 L 516 336 L 484 316 L 474 294 L 462 326 L 442 336 L 466 346"/>' +
      // Aile droite
      '<path d="M 332 292 C 378 242, 434 214, 468 214 C 452 240, 444 264, 458 288 C 436 286, 420 296, 416 316 C 398 310, 382 322, 376 340 C 368 358, 376 382, 378 398"/>' +
      '</g>';
  };
  var DRA_STRUCTURE = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Membrane d'aile (rayons)
      '<path d="M 340 310 Q 394 282 458 288"/>' +
      '<path d="M 348 326 Q 388 308 416 316"/>' +
      // Petite aile gauche entrevue
      '<path d="M 218 292 C 194 272, 168 268, 152 280 C 166 294, 174 312, 172 328 Q 190 324 202 332"/>' +
      // Plastron / ventre rond avec rayures horizontales
      '<path d="M 250 286 C 228 334, 232 406, 266 446 C 304 452, 336 426, 338 366 C 340 326, 326 298, 298 284"/>' +
      '<path d="M 244 318 Q 284 328 322 316 M 238 350 Q 282 362 332 348 M 242 384 Q 282 396 330 382 M 252 418 Q 284 426 320 416"/>' +
      // Petit bras avant gauche
      '<path d="M 232 324 C 216 348, 224 378, 248 380"/>' +
      '</g>';
  };
  var DRA_DETAILS = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Grands yeux ronds joyeux
      '<ellipse cx="242" cy="202" rx="16" ry="20"/>' +
      '<ellipse cx="300" cy="204" rx="15" ry="19"/>' +
      '<circle cx="246" cy="204" r="8" fill="' + stroke + '"/>' +
      '<circle cx="303" cy="206" r="7.5" fill="' + stroke + '"/>' +
      '<circle cx="242" cy="197" r="3.5" fill="#FFFFFF" stroke="none"/>' +
      '<circle cx="299" cy="199" r="3" fill="#FFFFFF" stroke="none"/>' +
      // Sourcils et narines
      '<path d="M 226 174 Q 242 164 256 172 M 288 174 Q 302 166 316 176"/>' +
      '<circle cx="178" cy="228" r="3" fill="' + stroke + '"/>' +
      '<circle cx="192" cy="230" r="3" fill="' + stroke + '"/>' +
      // Grand sourire
      '<path d="M 176 250 Q 214 268 256 248"/>' +
      // Petites écailles dorsales / griffes
      '<path d="M 332 246 L 348 242 L 338 260"/>' +
      '<path d="M 218 470 L 218 481 M 234 470 L 234 481 M 250 470 L 250 481"/>' +
      '<path d="M 326 474 L 326 485 M 342 474 L 342 485 M 358 474 L 358 485"/>' +
      '<path d="M 242 368 L 248 378 M 234 372 L 240 380"/>' +
      '</g>';
  };
  var DRA_REFERENCE =
    '<g stroke="#1F1C18" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
    // Ailes
    '<path d="M 332 292 C 378 242, 434 214, 468 214 C 452 240, 444 264, 458 288 C 436 286, 420 296, 416 316 C 398 310, 382 322, 376 340 L 332 320 Z" fill="#86EFAC"/>' +
    '<path d="M 218 292 C 194 272, 168 268, 152 280 C 166 294, 174 312, 172 328 Q 190 324 202 332 Z" fill="#86EFAC"/>' +
    // Corps & queue
    '<path d="M 246 280 C 212 310, 198 368, 212 426 C 198 446, 198 476, 226 482 L 266 482 C 280 482, 284 468, 276 456 Q 292 462 308 456 C 300 470, 306 486, 324 486 L 362 486 C 384 486, 386 454, 368 434 C 424 436, 476 408, 488 358 L 516 336 L 484 316 L 474 294 L 462 326 L 442 336 L 466 346 C 452 380, 414 398, 378 398 C 376 358, 362 312, 326 280 Z" fill="#4ADE80"/>' +
    // Ventre crème
    '<path d="M 250 286 C 228 334, 232 406, 266 446 C 304 452, 336 426, 338 366 C 340 326, 326 298, 298 284 Z" fill="#FEF3C7"/>' +
    // Cornes
    '<path d="M 224 156 C 216 122, 224 102, 238 106 C 240 120, 246 138, 250 146 Z" fill="#FBBF24"/>' +
    '<path d="M 284 146 C 292 118, 306 98, 322 104 C 318 122, 314 142, 312 156 Z" fill="#FBBF24"/>' +
    // Tête
    '<path d="M 224 156 Q 268 134 312 156 C 350 176, 356 226, 332 262 C 322 276, 308 282, 294 282 L 246 280 C 226 276, 204 274, 178 264 C 156 256, 154 228, 166 218 C 174 198, 192 170, 224 156 Z" fill="#4ADE80"/>' +
    '</g>' +
    DRA_STRUCTURE('#1F1C18', '3') +
    DRA_DETAILS('#1F1C18', '3.5');

  /* ---- 3. Fusée spatiale (ligne claire) ---- */
  var RKT_CONSTRUCTION = function (stroke, opacity) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="2.8" stroke-linecap="round" opacity="' + opacity + '">' +
      '<line x1="300" y1="54" x2="300" y2="548" stroke-width="2" stroke-dasharray="6 6"/>' +
      '<ellipse cx="300" cy="272" rx="76" ry="184" stroke-dasharray="9 7"/>' +
      '<polygon points="300,72 246,184 354,184" stroke-dasharray="8 6"/>' +
      '<circle cx="300" cy="252" r="34" stroke-dasharray="7 6"/>' +
      '<polygon points="228,360 154,484 236,448" stroke-dasharray="8 6"/>' +
      '<polygon points="372,360 446,484 364,448" stroke-dasharray="8 6"/>' +
      '</g>';
  };
  var RKT_SILHOUETTE = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Fuselage ogive
      '<path d="M 300 72 C 254 134, 224 220, 224 316 C 224 378, 240 426, 258 456 L 342 456 C 360 426, 376 378, 376 316 C 376 220, 346 134, 300 72 Z"/>' +
      // Ailerons gauche / droite
      '<path d="M 228 348 C 186 382, 160 432, 154 484 Q 196 462 238 456"/>' +
      '<path d="M 372 348 C 414 382, 440 432, 446 484 Q 404 462 362 456"/>' +
      // Tuyère
      '<path d="M 272 456 L 264 480 L 336 480 L 328 456"/>' +
      '</g>';
  };
  var RKT_STRUCTURE = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Aileron central
      '<path d="M 300 356 L 288 490 L 312 490 L 300 356"/>' +
      // Bandes horizontales
      '<path d="M 244 176 Q 300 192 356 176"/>' +
      '<path d="M 226 322 Q 300 342 374 322"/>' +
      '<path d="M 238 394 Q 300 412 362 394"/>' +
      // Hublot rond
      '<circle cx="300" cy="252" r="34"/>' +
      '<circle cx="300" cy="252" r="24"/>' +
      // Flamme de décollage
      '<path d="M 274 488 C 266 516, 282 538, 300 554 C 318 538, 334 516, 326 488"/>' +
      '</g>';
  };
  var RKT_DETAILS = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Antenne / pointe au sommet
      '<line x1="300" y1="72" x2="300" y2="48"/>' +
      '<circle cx="300" cy="44" r="5" fill="' + stroke + '"/>' +
      // Reflet du hublot
      '<path d="M 288 242 A 16 16 0 0 1 308 238"/>' +
      // Rivets du hublot et des bandes
      '<circle cx="300" cy="222" r="2" fill="' + stroke + '"/><circle cx="300" cy="282" r="2" fill="' + stroke + '"/>' +
      '<circle cx="270" cy="252" r="2" fill="' + stroke + '"/><circle cx="330" cy="252" r="2" fill="' + stroke + '"/>' +
      // Damier / lignes verticales sur la bande inférieure
      '<line x1="264" y1="331" x2="264" y2="401"/>' +
      '<line x1="300" y1="333" x2="300" y2="356"/>' +
      '<line x1="336" y1="331" x2="336" y2="401"/>' +
      // Flamme intérieure + petites étoiles
      '<path d="M 288 492 C 284 510, 294 522, 300 532 C 306 522, 316 510, 312 492"/>' +
      '<path d="M 122 146 L 122 166 M 112 156 L 132 156"/>' +
      '<path d="M 468 184 L 468 202 M 459 193 L 477 193"/>' +
      '<circle cx="146" cy="272" r="4" fill="' + stroke + '"/><circle cx="448" cy="112" r="4" fill="' + stroke + '"/>' +
      '</g>';
  };
  var RKT_REFERENCE =
    '<g stroke="#1F1C18" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M 274 488 C 266 516, 282 538, 300 554 C 318 538, 334 516, 326 488 Z" fill="#F97316"/>' +
    '<path d="M 288 492 C 284 510, 294 522, 300 532 C 306 522, 316 510, 312 492 Z" fill="#FACC15"/>' +
    '<path d="M 228 348 C 186 382, 160 432, 154 484 Q 196 462 238 456 Z" fill="#DC2626"/>' +
    '<path d="M 372 348 C 414 382, 440 432, 446 484 Q 404 462 362 456 Z" fill="#DC2626"/>' +
    '<path d="M 300 72 C 254 134, 224 220, 224 316 C 224 378, 240 426, 258 456 L 342 456 C 360 426, 376 378, 376 316 C 376 220, 346 134, 300 72 Z" fill="#FFFFFF"/>' +
    '<path d="M 300 72 C 276 106, 256 140, 244 176 Q 300 192 356 176 C 344 140, 324 106, 300 72 Z" fill="#DC2626"/>' +
    '<path d="M 226 322 Q 300 342 374 322 L 362 394 Q 300 412 238 394 Z" fill="#DC2626"/>' +
    '<path d="M 264 331 L 300 333 L 300 404 L 264 401 Z" fill="#FFFFFF"/>' +
    '<circle cx="300" cy="252" r="34" fill="#9CA3AF"/>' +
    '<circle cx="300" cy="252" r="24" fill="#93C5FD"/>' +
    '<path d="M 300 356 L 288 490 L 312 490 Z" fill="#DC2626"/>' +
    '<path d="M 272 456 L 264 480 L 336 480 L 328 456 Z" fill="#4B5563"/>' +
    '</g>' +
    RKT_DETAILS('#1F1C18', '3.5');

  /* ---- 4. Château fort ---- */
  var CST_CONSTRUCTION = function (stroke, opacity) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="2.8" stroke-linecap="round" opacity="' + opacity + '">' +
      '<rect x="92" y="254" width="98" height="236" stroke-dasharray="9 7"/>' +
      '<rect x="410" y="254" width="98" height="236" stroke-dasharray="9 7"/>' +
      '<rect x="190" y="316" width="220" height="174" stroke-dasharray="9 7"/>' +
      '<rect x="242" y="198" width="116" height="118" stroke-dasharray="9 7"/>' +
      '<polygon points="232,198 300,104 368,198" stroke-dasharray="8 6"/>' +
      '<line x1="300" y1="68" x2="300" y2="510" stroke-width="2" stroke-dasharray="5 6"/>' +
      '</g>';
  };
  var CST_SILHOUETTE = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Sol
      '<path d="M 56 490 L 544 490"/>' +
      // Tour gauche + créneaux
      '<path d="M 92 490 L 92 254 L 84 254 L 84 226 L 106 226 L 106 244 L 122 244 L 122 226 L 144 226 L 144 244 L 160 244 L 160 226 L 182 226 L 182 244 L 198 244 L 198 254 L 190 254 L 190 490"/>' +
      // Tour droite + créneaux
      '<path d="M 410 490 L 410 254 L 402 254 L 402 226 L 424 226 L 424 244 L 440 244 L 440 226 L 462 226 L 462 244 L 478 244 L 478 226 L 500 226 L 500 244 L 516 244 L 516 254 L 508 254 L 508 490"/>' +
      // Rempart central + créneaux
      '<path d="M 190 316 L 210 316 L 210 300 L 228 300 L 228 316 L 242 316"/>' +
      '<path d="M 358 316 L 372 316 L 372 300 L 390 300 L 390 316 L 410 316"/>' +
      // Donjon central + toit pointu
      '<path d="M 242 316 L 242 204 L 228 204 L 300 104 L 372 204 L 358 204 L 358 316"/>' +
      '</g>';
  };
  var CST_STRUCTURE = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Grande porte en ogive + herse
      '<path d="M 252 490 L 252 414 C 252 374, 348 374, 348 414 L 348 490"/>' +
      '<path d="M 262 490 L 262 418 C 262 386, 338 386, 338 418 L 338 490"/>' +
      // Drapeaux
      '<path d="M 300 104 L 300 62 L 344 74 L 300 86"/>' +
      '<path d="M 141 226 L 141 188 L 176 198 L 141 208"/>' +
      '<path d="M 459 226 L 459 188 L 494 198 L 459 208"/>' +
      // Fenêtres des tours et du donjon
      '<path d="M 126 322 L 126 296 A 15 15 0 0 1 156 296 L 156 322 Z"/>' +
      '<path d="M 444 322 L 444 296 A 15 15 0 0 1 474 296 L 474 322 Z"/>' +
      '<path d="M 284 268 L 284 240 A 16 16 0 0 1 316 240 L 316 268 Z"/>' +
      // Lignes d'assise sous les créneaux
      '<line x1="92" y1="268" x2="190" y2="268"/>' +
      '<line x1="410" y1="268" x2="508" y2="268"/>' +
      '<line x1="190" y1="334" x2="410" y2="334"/>' +
      '</g>';
  };
  var CST_DETAILS = function (stroke, w) {
    return '<g fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' +
      // Grille de la herse
      '<line x1="280" y1="398" x2="280" y2="490"/><line x1="300" y1="394" x2="300" y2="490"/><line x1="320" y1="398" x2="320" y2="490"/>' +
      '<line x1="262" y1="426" x2="338" y2="426"/><line x1="262" y1="458" x2="338" y2="458"/>' +
      // Meurtrières basses
      '<path d="M 141 384 L 141 424 M 459 384 L 459 424"/>' +
      // Pierres de taille discrètes
      '<path d="M 106 346 L 136 346 M 106 360 L 122 360 M 152 446 L 178 446"/>' +
      '<path d="M 468 346 L 496 346 M 424 446 L 452 446"/>' +
      '<path d="M 206 374 L 236 374 M 368 386 L 394 386 M 204 446 L 230 446 M 372 446 L 398 446"/>' +
      // Touffes d'herbe au pied des murs
      '<path d="M 74 490 L 70 478 M 74 490 L 78 476 M 526 490 L 520 478 M 526 490 L 534 478"/>' +
      '</g>';
  };
  var CST_REFERENCE =
    '<g stroke="#1F1C18" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="190" y="316" width="220" height="174" fill="#E5E7EB"/>' +
    '<rect x="242" y="204" width="116" height="112" fill="#D6D3D1"/>' +
    '<path d="M 228 204 L 300 104 L 372 204 Z" fill="#C24D2C"/>' +
    '<path d="M 92 490 L 92 254 L 84 254 L 84 226 L 106 226 L 106 244 L 122 244 L 122 226 L 144 226 L 144 244 L 160 244 L 160 226 L 182 226 L 182 244 L 198 244 L 198 254 L 190 254 L 190 490 Z" fill="#E7E5E4"/>' +
    '<path d="M 410 490 L 410 254 L 402 254 L 402 226 L 424 226 L 424 244 L 440 244 L 440 226 L 462 226 L 462 244 L 478 244 L 478 226 L 500 226 L 500 244 L 516 244 L 516 254 L 508 254 L 508 490 Z" fill="#E7E5E4"/>' +
    '<path d="M 252 490 L 252 414 C 252 374, 348 374, 348 414 L 348 490 Z" fill="#78350F"/>' +
    '<path d="M 300 62 L 344 74 L 300 86 Z" fill="#DC2626"/>' +
    '<path d="M 141 188 L 176 198 L 141 208 Z" fill="#2563EB"/>' +
    '<path d="M 459 188 L 494 198 L 459 208 Z" fill="#2563EB"/>' +
    '<path d="M 126 322 L 126 296 A 15 15 0 0 1 156 296 L 156 322 Z" fill="#374151"/>' +
    '<path d="M 444 322 L 444 296 A 15 15 0 0 1 474 296 L 474 322 Z" fill="#374151"/>' +
    '<path d="M 284 268 L 284 240 A 16 16 0 0 1 316 240 L 316 268 Z" fill="#374151"/>' +
    '<path d="M 56 490 L 544 490" fill="none"/>' +
    '</g>' +
    CST_DETAILS('#1F1C18', '3');

  var CURATED_DEFS = {
    renard: {
      id: 'renard',
      shortTitle: 'Renard endormi',
      subject: 'Renard endormi',
      subjectCategory: 'Animal',
      proportionTip: 'Le renard tient dans un grand ovale horizontal : sa tête ronde est posée à gauche et la grosse queue touffue revient se lover juste devant son museau.',
      assistantReply: 'Voici un modèle d’atelier pour dessiner un renard endormi tout en douceur ! Clique sur « Plein écran » pour recopier facilement.',
      keywords: /\brenard(s|eau)?\b/i,
      construction: FOX_CONSTRUCTION,
      silhouette: FOX_SILHOUETTE,
      structure: FOX_STRUCTURE,
      details: FOX_DETAILS,
      reference: FOX_REFERENCE,
      titles: ['Ovale du corps et tête', 'Silhouette et grande queue', 'Masque facial et pointe', 'Yeux fermés et fourrure', 'Encrage final propre'],
      instructions: [
        'Trace légèrement un grand ovale horizontal pour le corps roulé en boule, un cercle incliné à gauche pour la tête, deux triangles pour les oreilles et l’arc de la queue.',
        'En suivant les guides, dessine le contour continu des oreilles pointues, du dos arrondi, de la grosse queue touffue qui revient devant le museau et de la joue duveteuse.',
        'Ajoute l’intérieur des oreilles, le dessus de la queue, le zig-zag doux de la pointe blanche et les courbes qui séparent le masque roux des joues blanches.',
        'Place les deux yeux fermés en arcs calmes, la petite truffe ovale noire près de la queue, le sourire discret et quelques touffes de fourrure.',
        'Repasse l’ensemble au feutre noir propre en courbes fluides, puis gomme les guides bleus. Ton renard endormi est prêt !'
      ],
      elements: [
        ['Ovale du corps', 'Cercle de la tête', 'Triangles des oreilles', 'Arc de la queue'],
        ['Oreilles pointues', 'Dos arrondi', 'Queue enroulée', 'Joue gauche'],
        ['Intérieur des oreilles', 'Pointe de la queue', 'Masque facial', 'Patte rentrée'],
        ['Yeux fermés', 'Truffe noire', 'Touffes de poils', 'Petits Z de sommeil'],
        ['Trait noir définitif', 'Nettoyage des guides']
      ],
      tips: [
        'Garde la courbe du dos très souple : elle donne toute l’impression de confort.',
        'La queue doit être presque aussi épaisse que la tête pour un effet tout doux.',
        'La ligne en zig-zag marque la fameuse pointe blanche du renard.',
        'Un léger décalage entre les deux yeux fermés rend la pose plus naturelle.',
        'Laisse le ventre, les joues et le bout de la queue en blanc lors du coloriage !'
      ]
    },
    dragon: {
      id: 'dragon',
      shortTitle: 'Dragon mignon',
      subject: 'Dragon mignon',
      subjectCategory: 'Créature fantastique',
      proportionTip: 'Pour un bébé dragon attachant, la tête est presque aussi large que le ventre rond, et les cornes restent courtes et arrondies.',
      assistantReply: 'C’est parti ! Voici un modèle d’atelier étape par étape pour dessiner un dragon mignon.',
      keywords: /\bdragon(s|net)?\b/i,
      construction: DRA_CONSTRUCTION,
      silhouette: DRA_SILHOUETTE,
      structure: DRA_STRUCTURE,
      details: DRA_DETAILS,
      reference: DRA_REFERENCE,
      titles: ['Formes de base et pose', 'Silhouette, ailes et queue', 'Ventre strié et membranes', 'Yeux joyeux et griffes', 'Encrage final propre'],
      instructions: [
        'Trace deux ovales pour la tête et le corps assis, un petit rond devant pour le museau, deux ovales pour les pieds, un triangle pour l’aile et la courbe de la queue.',
        'Relie les formes en traçant le museau, les deux petites cornes courbes, les pattes assises, l’aile déployée à droite et la queue terminée en pointe de cœur.',
        'Ajoute les nervures de l’aile, la petite aile gauche entrevue, le ventre rond avec ses stries horizontales et le petit bras avant replié.',
        'Dessine les grands yeux ronds avec leurs reflets blancs, les sourcils, les petites narines, le large sourire, l’écaille sur le dos et les petites griffes.',
        'Repasse au feutre noir net et gomme les guides de construction. Tu peux ensuite le colorier en vert, turquoise ou rouge !'
      ],
      elements: [
        ['Ovale de la tête', 'Museau rond', 'Corps assis', 'Triangle de l’aile'],
        ['Cornes courbes', 'Contour global', 'Aile droite', 'Queue en flèche'],
        ['Nervures d’aile', 'Aile gauche', 'Ventre rayé', 'Bras avant'],
        ['Grands yeux', 'Reflets blancs', 'Sourire et narines', 'Petites griffes'],
        ['Trait noir définitif', 'Nettoyage des guides']
      ],
      tips: [
        'Incline légèrement la tête vers le museau pour une attitude curieuse et sympathique.',
        'Les creux entre les pointes de l’aile doivent être bien arrondis comme des arcs.',
        'Courbe les rayures du ventre pour montrer le volume tout rond du dragon.',
        'Laisse un petit rond blanc dans chaque pupille pour illuminer le regard.',
        'Repasse d’abord les yeux et le visage pour ne pas effacer tes repères.'
      ]
    },
    fusee: {
      id: 'fusee',
      shortTitle: 'Fusée spatiale',
      subject: 'Fusée spatiale',
      subjectCategory: 'Objet / Véhicule',
      proportionTip: 'Trace impérativement l’axe vertical central en premier : il garantit que le nez de la fusée, le hublot et les deux ailerons latéraux sont parfaitement symétriques.',
      assistantReply: 'Décollage immédiat ! Voici un modèle d’atelier façon BD franco-belge pour dessiner une fusée spatiale.',
      keywords: /\bfus[eé]e(s)?\b/i,
      construction: RKT_CONSTRUCTION,
      silhouette: RKT_SILHOUETTE,
      structure: RKT_STRUCTURE,
      details: RKT_DETAILS,
      reference: RKT_REFERENCE,
      titles: ['Axe central et volumes', 'Ogive, ailerons et tuyère', 'Hublot, bandes et flamme', 'Antenne, rivets et étoiles', 'Encrage final propre'],
      instructions: [
        'Trace un grand axe vertical bien droit, un grand ovale pour le corps, un triangle pointu au sommet, un cercle pour le hublot et deux triangles pour les ailerons.',
        'Dessine la belle courbe symétrique du fuselage en ogive, les deux grands ailerons courbés sur les côtés et la tuyère plate sous la fusée.',
        'Ajoute l’aileron central, les trois bandes courbes qui suivent la rondeur du métal, le double cercle du hublot et le contour de la flamme.',
        'Complète avec la petite antenne du sommet, les rivets autour du hublot, la séparation du damier, la flamme intérieure et quelques étoiles autour.',
        'Repasse tous les contours au feutre noir et gomme les axes. Colorie les bandes et les ailerons en rouge vif pour un style BD classique !'
      ],
      elements: [
        ['Axe vertical', 'Ovale du corps', 'Cône du nez', 'Triangles des ailerons'],
        ['Contour en ogive', 'Ailerons latéraux', 'Tuyère arrière'],
        ['Aileron central', 'Bandes courbes', 'Double hublot', 'Flamme'],
        ['Antenne', 'Rivets', 'Damier', 'Étoiles'],
        ['Trait noir définitif', 'Nettoyage des guides']
      ],
      tips: [
        'Vérifie que les deux côtés sont à la même distance de l’axe vertical.',
        'Élargis doucement les ailerons vers le bas pour une allure élancée et stable.',
        'Courbe légèrement les bandes vers le bas pour donner un effet 3D cylindrique.',
        'Un petit arc blanc sur la vitre du hublot donne aussitôt l’impression de verre.',
        'Utilise une règle seulement pour l’axe central, puis dessine les courbes à main levée.'
      ]
    },
    chateau: {
      id: 'chateau',
      shortTitle: 'Château fort',
      subject: 'Château fort',
      subjectCategory: 'Architecture',
      proportionTip: 'Le château est construit comme un jeu de cubes symétriques : deux hautes tours égales encadrent un mur plus bas et un donjon central encore plus haut.',
      assistantReply: 'Et voilà ! Voici un modèle d’atelier étape par étape pour dessiner un château fort.',
      keywords: /\bch[aâ]teau(x)?(\s+fort)?\b/i,
      construction: CST_CONSTRUCTION,
      silhouette: CST_SILHOUETTE,
      structure: CST_STRUCTURE,
      details: CST_DETAILS,
      reference: CST_REFERENCE,
      titles: ['Blocs géométriques et axe', 'Tours, créneaux et toit', 'Porte, drapeaux et fenêtres', 'Herse, pierres et herbe', 'Encrage final propre'],
      instructions: [
        'Trace un axe vertical central, deux grands rectangles pour les tours extérieures, un rectangle large pour le rempart et le donjon surmonté de son triangle.',
        'Dessine la ligne de sol, les murs des tours, les créneaux réguliers au sommet, le rempart central et le grand toit pointu du donjon.',
        'Ajoute la grande porte voûtée en double arc, les trois drapeaux qui flottent vers la droite, les fenêtres arquées et les lignes d’assise sous les créneaux.',
        'Trace le quadrillage de la herse, les fines meurtrières, quelques groupes de pierres de taille et des touffes d’herbe au pied du château.',
        'Repasse tous les traits au feutre noir bien net puis gomme les rectangles de construction.'
      ],
      elements: [
        ['Axe central', 'Deux tours', 'Rempart', 'Donjon et toit'],
        ['Ligne de sol', 'Créneaux', 'Toit pointu'],
        ['Grande porte', 'Trois drapeaux', 'Fenêtres arquées'],
        ['Grille de la herse', 'Meurtrières', 'Pierres de taille', 'Herbe'],
        ['Trait noir définitif', 'Nettoyage des guides']
      ],
      tips: [
        'Les deux tours doivent avoir exactement la même largeur et la même hauteur.',
        'Dessine les créneaux en alternant un « haut » et un « bas » réguliers.',
        'Fais pointer tous les drapeaux dans la même direction pour montrer le vent.',
        'Quelques pierres isolées suffisent à suggérer un vieux mur sans le surcharger.',
        'Les toits rouges ou bleus font ressortir immédiatement les murs gris clair.'
      ]
    }
  };

  // Ajouter Renard endormi et Dragon mignon à la galerie rapide
  window.CROQUIS_DEMOS.renard = buildCuratedTutorial(CURATED_DEFS.renard, 'red');
  window.CROQUIS_DEMOS.renard.shortTitle = 'Renard endormi';
  window.CROQUIS_DEMOS.renard.isDemo = true;
  window.CROQUIS_DEMOS.dragon = buildCuratedTutorial(CURATED_DEFS.dragon, 'red');
  window.CROQUIS_DEMOS.dragon.shortTitle = 'Dragon mignon';
  window.CROQUIS_DEMOS.dragon.isDemo = true;

  window.CROQUIS_CATALOG = {
    gaulois: window.CROQUIS_DEMOS.gaulois,
    chat: window.CROQUIS_DEMOS.chat,
    renard: CURATED_DEFS.renard,
    dragon: CURATED_DEFS.dragon,
    fusee: CURATED_DEFS.fusee,
    chateau: CURATED_DEFS.chateau
  };

  window.findCuratedTutorial = function (text, highlightColor) {
    var q = String(text || '').trim();
    if (!q) return null;
    var keys = ['renard', 'dragon', 'fusee', 'chateau'];
    for (var i = 0; i < keys.length; i++) {
      var def = CURATED_DEFS[keys[i]];
      if (def.keywords.test(q)) {
        return buildCuratedTutorial(def, highlightColor);
      }
    }
    if (/\bchat(s|on)?\b/i.test(q) && !/(pirate|chapeau|aile|robot|espace|armure|chevalier|sorcier)/i.test(q)) {
      var cat = window.CROQUIS_DEMOS.chat;
      return Object.assign({}, cat, {
        id: 'curated_chat_' + Date.now(),
        isDemo: false,
        fromChat: true,
        isCurated: true,
        renderMode: 'vector',
        assistantReply: 'Voici un modèle d’atelier pour dessiner un chat assis étape par étape ! Clique sur « Plein écran » pour recopier confortablement.',
        steps: cat.steps.map(function (s) { return Object.assign({}, s); })
      });
    }
    if (/\b(ast[eé]rix|gaulois)\b/i.test(q) && !/(ob[eé]lix|id[eé]fix|sans)/i.test(q)) {
      var g = window.CROQUIS_DEMOS.gaulois;
      return Object.assign({}, g, {
        id: 'curated_gaulois_' + Date.now(),
        isDemo: false,
        fromChat: true,
        isCurated: true,
        renderMode: 'vector',
        assistantReply: 'Voici un modèle d’atelier façon guerrier gaulois BD en 5 étapes !',
        steps: g.steps.map(function (s) { return Object.assign({}, s); })
      });
    }
    return null;
  };
})();
