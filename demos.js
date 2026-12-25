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
})();
