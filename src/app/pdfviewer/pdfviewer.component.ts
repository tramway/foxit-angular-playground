import { Component, OnInit, ViewEncapsulation, ElementRef } from '@angular/core';
import license from '../license-key.js';
import * as UIExtension from '@foxitsoftware/foxit-pdf-sdk-for-web-library';
import { fromEvent, switchMap, map, firstValueFrom, from, catchError, of, tap } from 'rxjs';


@Component({
    selector: 'app-foxitpdfviewer',
    template: `
    <button (click)="enableEraser()">Eraser</button>
`,
    styleUrls: ['./pdfviewer.component.css'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class PDFViewerComponent implements OnInit {

  pdfui: any;
  constructor(
    private element: ElementRef
  ) { }

  async enableEraser() {
    (await this.pdfui.getPDFViewer()).setEraserSize(20);
    (await this.pdfui.getPDFViewer()).getStateHandlerManager().switchTo(UIExtension.PDFViewCtrl.constants.STATE_HANDLER_NAMES.STATE_HANDLER_ERASER, {})
  }

  ngOnInit() {
    const CustomAppearance = UIExtension.appearances.Appearance.extend({
      getLayoutTemplate: () => {
        // return content.createEmbeddedView();
        const test = this.element.nativeElement.querySelector('#layout-template');
        console.log(test);
        return `

        <webpdf>
            <div name="toolbar" style="display: flex; flex-direction: row; padding: 6px;">
                <open-localfile-button></open-localfile-button>
                <download-file-button></download-file-button>
            </div>
            <div class="fv__ui-body">
                <viewer @touch-to-scroll></viewer>
            </div>
        </webpdf>
`
      },
      getDefaultFragments: function () {
        return [{
          target: 'toolbar',
          action: 'append',
          template: `<test-web-component></test-web-component>`
        },
        ];
      },
      beforeMounted: function (root) {
        this.toolbarComponent = root.getComponentByName('toolbar')
      },
      disableAll: function () {
        this.toolbarComponent.disable();
      },
      enableAll: function () {
        this.toolbarComponent.enable();
      }
    });
      this.pdfui = new UIExtension.PDFUI({
        viewerOptions: {
          libPath: '/foxit-lib',
          jr: {
            ...license,
            fontPath: location.origin + '/assets/external/brotli/'
          },
        },
        appearance: CustomAppearance,
        renderTo: this.element.nativeElement,
        addons: UIExtension.PDFViewCtrl.DeviceInfo.isMobile ?
          '/foxit-lib/uix-addons/allInOne.mobile.js' :
          '/foxit-lib/uix-addons/allInOne.js'
      });


    fromEvent<PointerEvent>(this.element.nativeElement, 'click')
      .pipe(
        tap(async (event: PointerEvent) => {

          const viewer = (await this.pdfui.getPDFViewer());
          const pdfCoordsOfClick = await viewer.convertClientCoordToPDFCoord({ x: event.clientX, y: event.clientY });
          const page = (await viewer.getCurrentPDFDoc()?.getPageByIndex(0))!;
          console.log(await page.getAnnots());
          console.log(
            await page.getAnnotIdAtDevicePoint(
              page.reverseDevicePoint([event.clientX, event.clientY]) as any,
              30,
              page.getDeviceMatrix(),
            ),
          );
          console.log(
            'found annotation',
            await page.getAnnotObjectNumAtDevicePoint([event.clientX, event.clientY ], 30, page.getDeviceMatrix()),
          );
            }),
          )
      .subscribe();
  }

}
